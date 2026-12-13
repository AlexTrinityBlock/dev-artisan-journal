---
title: "無狀態 AI Agent 沙箱實戰：用「下載 → 執行 → 回傳靜態儲存 → 還原」安全完成複雜檔案編輯"
description: "當 AI Agent 需要執行多檔重構、編譯檢查、ffmpeg 轉檔或 AST 腳本時，保留長期有狀態容器會累積髒資料與跨租戶風險。本文完整拆解「下指令 → 下載 → 隔離執行 → 回傳安全靜態儲存 → 快速還原」五步驟無狀態即拋型沙箱架構，比較 OverlayFS、tmpfs 與容器快照還原延遲，並提供可直接落地的安全檢查清單。"
pubDate: 2026-12-07T17:27:09+01:00
category: "Systems"
tags: ["AI Agents", "Sandboxing", "Containers", "Object Storage", "OverlayFS", "Architecture"]
keywords: ["無狀態 AI Agent 沙箱", "即拋型容器沙箱", "OverlayFS 毫秒級還原", "Pre-signed 物件儲存邊界", "多租戶安全隔離", "Agent 程式碼執行環境", "AI 工程師", "Agentic AI 架構", "雲端原生安全", "系統架構設計"]
featured: false
author: "Alex.Hsiao"
readTime: "8 min read"
cardImage: "./cover.webp"
cardImageAlt: "無狀態即拋型 AI Agent 沙箱五步驟生命週期封面圖，涵蓋安全靜態物件儲存邊界、隔離容器執行與快速還原機制"
---

讓 AI Agent 在伺服器上處理真實世界的檔案任務時，很快就會遇到單純的「純文字編輯 API」無法勝任的場景：例如同時重構數十個原始碼檔案並執行編譯檢查、用 `ffmpeg` 或 `pandoc` 做影音與文件轉檔、跑一段自訂 AST 腳本批次修改設定，或是解壓縮整份歸檔、處理完畢再重新打包。這些操作往往依賴完整的 POSIX 檔案系統與本地 CLI 工具鏈，必須在**獨立的容器檔案系統**裡才跑得動。然而，只要你為了省事而讓 Agent 重複使用同一座長期運行的有狀態容器，系統就會開始累積上一輪任務殘留的暫存檔、背景孤兒行程、修改過的環境變數，甚至把 A 使用者的機密檔案不小心暴露給 B 使用者。解決這個問題最乾淨的做法，就是把執行環境徹底改造成**無狀態即拋型沙箱（Stateless Ephemeral Sandbox）**：用完即丟、每輪歸零，讓持久狀態只存在於**安全靜態物件儲存**之中。

<p class="mfig-source-note">核心技術參考文件：<a href="https://docs.kernel.org/filesystems/overlayfs.html">Overlay Filesystem — The Linux Kernel documentation</a> ｜ <a href="https://docs.kernel.org/filesystems/tmpfs.html">Tmpfs — The Linux Kernel documentation</a> ｜ <a href="https://man7.org/linux/man-pages/man2/openat2.2.html">openat2(2) - Linux manual page</a> ｜ <a href="https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html">File Upload Cheat Sheet - OWASP Cheat Sheet Series</a> ｜ <a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html">Sharing objects with presigned URLs - Amazon Simple Storage Service</a></p>

## 一、為什麼無狀態即拋型沙箱勝過持久有狀態容器？

許多團隊在打造檔案處理型 AI Agent 時，直覺做法是「為每個使用者或每個 Session 開一個長壽容器」，讓 Agent 像人類工程師一樣在裡面 `cd`、改檔、裝套件、下指令。這種設計在原型開發階段很順手，但一上線就會暴露四個難以收拾的結構性問題：

- **可重現性（Reproducibility）大幅提升：** 有狀態容器跑久了會累積隱性狀態（殘留的 `.pyc`、快取、半套的相依套件、被改亂的 `PATH`）。無狀態沙箱每次都從完全相同的唯讀基底映像檔啟動，同樣的輸入鍵值與命令在任何節點重跑，結果都完全一致，除錯時也能精準重現。
- **零跨租戶殘留（Zero Cross-Tenant Residue）：** 當 Worker 在單一任務結束後立即丟棄可寫層或重建環境，前一位使用者的輸入檔案、暫存憑證、Core Dump 或 `/tmp` 遺留物在物理上就已不存在，徹底切斷跨租戶資料外洩的途徑。
- **Worker 水平擴展極為容易：** 因為 Worker 之間不共享本地磁碟狀態，也不綁定特定 Session，你可以把無狀態 Worker 放進自動擴展群組（Auto Scaling Group）或 Kubernetes Job/Pool 裡，流量來了就加機器，任務結束就回收，完全不需要處理「Sticky Session」或跨節點搬移磁碟的問題。
- **爆炸半徑（Blast Radius）極小：** 即使某個惡意檔案或 Agent 誤下的指令把沙箱內的檔案系統搞崩、塞滿磁碟或觸發 OOM，受影響的也只有這一次為期數秒的單次任務。安全靜態物件儲存中的原始輸入檔依然完好無損，系統只要直接放棄這次輸出並回報失敗即可。

## 二、無狀態即拋型沙箱的五步驟工作流

整套架構的核心原則非常單純：**計算與檔案系統狀態完全即拋，資料的唯一真實來源（Source of Truth）永遠是安全靜態物件儲存。** 下面這張圖完整呈現一次複雜檔案編輯任務從派送到歸零的五步循環：

<figure class="fig">
<img src="/images/stateless-agent-ephemeral-sandbox/svg01-stateless-5step-lifecycle.svg" alt="無狀態即拋型 AI Agent 沙箱五步驟生命週期圖：01 AI Agent 下指令、02 Worker 從物件儲存下載檔案、03 隔離容器內執行程式、04 驗證後上傳回安全靜態物件儲存、05 立即丟棄暫存層還原沙箱" width="960" height="480" loading="lazy" />
<figcaption>FIG 01 // 無狀態即拋型沙箱五步驟循環：每個任務都從零開始，並在回傳靜態儲存後立即徹底歸零。</figcaption>
</figure>

### 步驟 1：AI Agent 下指令（Stateless Dispatch）

Agent 層不直接操作磁碟，也不持有任何長期開啟的 Shell Session。當需要進行複雜檔案操作時，Agent 送出一筆**完全自給自足的無狀態工具呼叫（Stateless Tool Call）**，內容只包含：
- **輸入物件鍵值（Input Keys）：** 例如 `tenants/u-42/inputs/archive.zip` 或對應的唯讀短效 Pre-signed GET URL。
- **執行命令與參數：** 例如要執行的腳本名稱、轉換參數或目標輸出路徑格式。
- **輸出位置約定：** 指定由平台控制的版本化輸出前綴（例如 `tenants/u-42/outputs/task-9f2a/`），Agent 本身不持有寫入整個 Bucket 的 IAM 權限。

```json
{
  "task_id": "t-9f2a",
  "input_keys": ["tenants/u-42/inputs/report-draft.tar.gz"],
  "command": ["python3", "/opt/tools/ast_refactor.py", "--strict"],
  "timeout_sec": 30,
  "output_prefix": "tenants/u-42/outputs/t-9f2a/"
}
```

### 步驟 2：Worker 下載檔案（Scoped Fetch）

排程器將任務交給一臺處於乾淨初始狀態的 Worker。Worker 在容器外部（或透過受控的 Sidecar/Init 步驟）使用**短效且限制路徑前綴的 Pre-signed GET URL**，從安全靜態物件儲存（如 Amazon S3、Cloudflare R2 或自架 MinIO）把待處理檔案拉取到沙箱專用的全新暫存工作區（例如 `/work/in/`）。

這個設計有兩個關鍵好處：第一，沙箱內部執行不可信程式碼的行程**完全不需要接觸物件儲存的長期金鑰（Access Key / IAM Role）**；第二，下載大小在讀取串流時就能嚴格計數，超過上限立刻中止，避免把 Worker 磁碟或記憶體撐爆。

### 步驟 3：執行 AI Agent 指令操作程式（Isolated Execution）

檔案就緒後，系統在隔離的容器檔案系統內啟動目標命令（例如 `ffmpeg` 轉碼、`pandoc` 轉檔、AST 改寫、編譯與單元測試，或解壓縮與重新打包）。為了確保單次任務無法突破容器邊界或破壞宿主機，執行層必須同時套用三道防線：

1. **唯讀根檔案系統（Read-only Rootfs）：** 容器作業系統本身與工具鏈掛載為唯讀，只有工作目錄（例如 `/work`）掛載在 OverlayFS 可寫層或 `tmpfs` 暫存區。
2. **資源硬上限（cgroups v2）：** 明確限制記憶體上限、`pids.max`（防 Fork Bomb）、CPU 配額與工作區磁碟配額，並關閉不必要的網路連線（`--network=none`），避免程式在執行期間外連偷傳資料或掃描內網。
3. **防符號連結逃逸（Symlink Escape Prevention）：** 當任務涉及解壓縮 `.zip`/`.tar` 或掃描大量目錄時，惡意歸檔檔常內含指向 `/etc/passwd` 或宿主掛載點的符號連結（Symlink）。Worker 在開啟、驗證或搬移工作區內的檔案時，應強制使用 `O_NOFOLLOW` 或 Linux `openat2(2)` 系統呼叫搭配 `RESOLVE_BENEATH` 旗標，從核心層級確保所有路徑解析絕不會跳出 `/work` 目錄之外。

### 步驟 4：上傳檔案回安全靜態物件儲存（Validated Put to Static Storage）

指令執行完成且退出碼（Exit Code）符合預期後，Worker **不會把整個 `/work` 目錄原封不動倒回儲存區**，而是先經過嚴格的輸出閘門檢查：
- 確認輸出檔案數量、單檔大小與總大小皆在合理範圍內。
- 檢查副檔名與實際檔頭（Magic Bytes）是否符合允許清單，拒絕未預期的可執行檔或腳本。
- 只將合格的輸出結果，透過**單次任務專用的短效 Pre-signed PUT URL**（限制前綴與 `Content-Length` 範圍）寫回物件儲存的獨立版本化路徑（例如 `outputs/t-9f2a/result.pdf`）。

<figure class="fig">
<img src="/images/stateless-agent-ephemeral-sandbox/svg02-object-storage-security-boundary.svg" alt="安全靜態物件儲存與即拋型 Worker 的安全邊界圖：左側 Zone A 為絕不執行程式的靜態物件儲存，右側 Zone B 為無長期憑證、網路隔離且唯讀根目錄的即拋型執行沙箱" width="960" height="480" loading="lazy" />
<figcaption>FIG 02 // 儲存與執行解耦：安全靜態物件儲存永遠只做為純靜態位元組倉庫，與無長期憑證的隔離 Worker 之間僅透過短效 Pre-signed URL 交換資料。</figcaption>
</figure>

把輸出寫回**安全靜態物件儲存**還有一層極其重要的安全意義：**儲存端永遠不執行任何程式**。配合獨立的靜態下載網域（與主應用程式不同源，避免同源 XSS 風險）、`Content-Disposition: attachment` 標頭以及 `X-Content-Type-Options: nosniff`，即使未來使用者從這個儲存路徑下載檔案，瀏覽器也不會把它當成網頁或腳本直接執行。

### 步驟 5：還原沙箱（Atomic Teardown & Reset）

當第 4 步上傳成功（或任務逾時／失敗）後，Worker 立刻進入還原階段：**丟棄 OverlayFS `upperdir`、卸載 `tmpfs`，或是直接銷毀並重建容器／快照**。整個工作區在數毫秒內恢復到與出廠完全一致的空白狀態，確保**零殘留**進入下一輪任務或下一位使用者的請求。

## 三、三種快速還原沙箱機制比較

在步驟 5「還原沙箱」的實作上，並不是每次都要花幾秒鐘從頭 `docker run` 拉起整座容器。實務上最常見的三種機制各有不同的延遲曲線與隔離深度，可以依照工作負載的風險等級與吞吐量需求來選擇：

<figure class="fig">
<img src="/images/stateless-agent-ephemeral-sandbox/svg03-sandbox-reset-mechanisms.svg" alt="三種無狀態沙箱還原機制比較圖：tmpfs 暫存卸載低於 1 ms、OverlayFS upperdir 丟棄約 1 至 5 ms、容器或微虛擬機快照重建約 50 至 150 ms" width="960" height="480" loading="lazy" />
<figcaption>FIG 03 // 三種快速還原機制比較：依據工作負載的檔案大小、工具鏈相依性與隔離要求，在亞毫秒級到百毫秒級之間做取捨。</figcaption>
</figure>

| 還原機制 | 典型還原延遲 | 隔離與狀態層範圍 | 適合的實務場景 |
| :--- | :--- | :--- | :--- |
| **`tmpfs` 暫存掛載卸載** | **`< 1 ms`** | 根檔案系統完全唯讀；所有暫存讀寫嚴格限制在記憶體內的 `/work` `tmpfs` 掛載點。 | 單檔或小型多檔轉檔、AST 改寫、純計算腳本（總工作集小於數百 MB、追求極致低延遲）。 |
| **OverlayFS `upperdir` 丟棄** | **`~1–5 ms`** | 基底映像檔為唯讀 `lowerdir`；所有新增、修改與刪除（Whiteout）皆落在任務專屬 `upperdir`。 | 需要模擬完整可寫根目錄的任務（例如編譯檢查、需要寫入 `/tmp` 或本地套件快取的工具）。 |
| **容器／快照重建** | **`~50–150 ms`** | 整個容器實例、Network/PID Namespace 或 MicroVM（如 Firecracker）連同記憶體與核心狀態一併銷毀重建。 | 執行高風險不可信程式碼、需要最強多租戶強隔離，或工具鏈可能留下背景行程的場景。 |

實務上還有一種常見的折衷模式：**暖池（Warm Pool）＋ 階段性淘汰**。平時用 `tmpfs` 或 OverlayFS `upperdir` 達到 `1–5 ms` 的極速重置以應付高併發，同時規定每個容器實例最多執行 N 次任務（或偵測到異常退出碼時）就強制觸發一次完整的容器／快照重建，兼顧速度與衛生。

## 四、實戰安全檢查清單（Production Security Checklist）

把「下載 → 執行 → 回傳 → 還原」這套五步循環真正搬上生產環境前，建議逐條核對以下五項安全底線：

1. **Pre-signed URL 最小權限與短效期：** 下載用 `GET` 與上傳用 `PUT` URL 分開簽發，TTL 壓在 `30–60` 秒內（視檔案大小調整），且嚴格綁定單一物件 Key 與 `content-length-range` 上限；沙箱內的運算行程絕不注入任何雲端存取金鑰。
2. **路徑遍歷與符號連結逃逸防護（`openat2` / `O_NOFOLLOW`）：** 只要任務會解壓縮歸檔檔或由 AI 產生檔案路徑，務必在開啟輸出檔或複製資料時使用 `O_NOFOLLOW`，或在 Linux 5.6+ 核心使用 `openat2(2)` 搭配 `RESOLVE_BENEATH | RESOLVE_NO_SYMLINKS`，確保任何 `../` 或符號連結都無法指向沙箱工作區以外的系統檔案。
3. **原子寫入與輸出白名單驗證：** 程式寫入輸出檔應先寫至暫存檔再 `rename()` 覆蓋，避免上傳到一半寫壞的殘缺檔案；上傳前先檢查檔案數量、大小上限與 Magic Bytes，拒絕不屬於預期格式的殘留檔案。
4. **嚴格逾時與 `pids.max` 資源隔離：** 設定牆上時鐘硬逾時（例如 `30s`），超時即以 `SIGKILL` 終止整個 Process Group；透過 cgroups 設定 `pids.max`（例如 `64` 或 `128`）、記憶體硬上限與 `--network=none`，防止 Fork Bomb、無窮迴圈或未授權網路外連。
5. **靜態儲存端的非執行強制標頭：** 寫回安全靜態物件儲存時，統一帶上 `Content-Disposition: attachment` 與明確安全的 `Content-Type`（或由靜態代理加上 `X-Content-Type-Options: nosniff`），並與主站台網域完全隔離，確保靜態儲存永遠只是純粹的資料層。

下面這段精簡的 Python 範例示範了 Worker 在步驟 4 讀取沙箱輸出目錄時，如何透過 `O_NOFOLLOW` 搭配檔案描述符驗證，避免讀取到被惡意替換成符號連結的目標檔案：

```python
import os
import stat

def safe_read_output_bytes(work_dir: str, rel_name: str, max_bytes: int) -> bytes:
    """Safely read an output file inside work_dir without following symlinks."""
    if os.path.isabs(rel_name) or ".." in rel_name.split(os.sep):
        raise ValueError("Invalid relative output path")

    dir_fd = os.open(work_dir, os.O_RDONLY | os.O_DIRECTORY)
    try:
        flags = os.O_RDONLY | os.O_NOFOLLOW
        fd = os.open(rel_name, flags, dir_fd=dir_fd)
        try:
            st = os.fstat(fd)
            if not stat.S_ISREG(st.st_mode):
                raise ValueError("Output target is not a regular file")
            if st.st_size > max_bytes:
                raise ValueError("Output exceeds maximum allowed size")
            with os.fdopen(fd, "rb") as f:
                return f.read(max_bytes + 1)[:max_bytes]
        except Exception:
            os.close(fd)
            raise
    finally:
        os.close(dir_fd)
```

只要把「**不信任本地持久狀態**」與「**資料只進不出靜態物件儲存**」這兩個原則貫徹到底，AI Agent 就能放心地使用各種強大的本地 CLI 工具與容器檔案系統完成複雜編輯，同時讓整個基礎設施維持輕量、可重現且易於水平擴展的安全狀態。

<p class="mfig-source-note">延伸閱讀與規格出處：<a href="https://docs.kernel.org/filesystems/overlayfs.html">Overlay Filesystem — The Linux Kernel documentation</a> ｜ <a href="https://docs.kernel.org/filesystems/tmpfs.html">Tmpfs — The Linux Kernel documentation</a> ｜ <a href="https://man7.org/linux/man-pages/man2/openat2.2.html">openat2(2) - Linux manual page</a> ｜ <a href="https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html">File Upload Cheat Sheet - OWASP Cheat Sheet Series</a> ｜ <a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html">Sharing objects with presigned URLs - Amazon Simple Storage Service</a></p>

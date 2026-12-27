# 087/IV

Game kinh dị tâm lý góc nhìn bodycam, chạy ngay trên trình duyệt, dựa trên [SCP-087](https://scp-wiki.wikidot.com/scp-087).
Bạn là D-7714. Em gái bạn, June, đã đi xuống cầu thang đó và không trở lên. Bạn tự xin xuống tìm em.

**Chơi: https://konnn04.is-a.dev/scp-087-games/**

![Nhìn xuống cầu thang SCP-087 qua camera đeo người](docs/screenshot.jpg)

> Có âm thanh lớn đột ngột và hình ảnh nhấp nháy. Có thể giảm cả hai trong Cài đặt. Nên đeo tai nghe.

- Phần mở đầu và 8 phần, 4 kết thúc
- Chiếu nghỉ lặp lại: ghi nhớ chi tiết, phát hiện điểm sai để chọn đi xuống hay quay lên
- Trốn trong bóng tối: tắt đèn, áp sát tường, nín thở khi nó đi ngang
- Một hành lang để khám phá, có câu đố và camera giám sát
- 11 trang tài liệu ẩn, có trang mở ra kết thúc thứ tư
- Tiếng Việt và tiếng Anh, đổi ở menu hoặc Cài đặt (giọng nói tiếng Anh)
- 4 mức đồ họa, tự chọn theo GPU, chạy được trên GPU tích hợp
- Ma nữ dựng bằng Blender (`tools/ghost.py`), các hình khối và vật liệu còn lại sinh bằng mã
- Hiệu ứng âm thanh từ bản thu thật

## Điều khiển

| Phím | Tác dụng |
| --- | --- |
| `W A S D` | Di chuyển |
| Chuột | Nhìn |
| `Shift` | Đi nhanh |
| `E` / chuột trái | Tương tác, gắn đèn, gõ cửa |
| `F` / chuột phải | Đèn pha |
| `C` | Cúi |
| `Space` (giữ) | Nín thở |
| `1 2 3` | Trả lời |
| `Tab` | Xem nhiệm vụ |
| `Esc` | Tạm dừng |

## Game bị giật?

Hãy bật tăng tốc phần cứng, game cũng tự nhắc khi phát hiện trình duyệt chưa dùng GPU.

1. Chrome: `chrome://settings/system`, Edge: `edge://settings/system`, bật "Use graphics acceleration when available".
2. Máy có card rời: Windows > Cài đặt > Hệ thống > Màn hình > Đồ họa, chọn trình duyệt, đặt "Hiệu suất cao".
3. Đóng hết cửa sổ trình duyệt rồi mở lại.

## Chạy trên máy

Cần Node.js 22 trở lên.

```sh
npm install
npm run dev     # http://localhost:8087, thêm ?debug để có công cụ thử
npm run build   # tạo dist/index.html, một tệp duy nhất, mở trực tiếp được
```

`npm run voices` tạo lại giọng cho các câu còn thiếu (thêm `-- --all` để tạo lại hết). Cần ffmpeg và Python 3.11, chạy bằng CPU:

```
uv venv --python 3.11 .cache/tts/env
uv pip install --python .cache/tts/env kokoro-onnx faster-whisper librosa pyloudnorm soundfile
```

Tải thêm `kokoro-v1.0.onnx` và `voices-v1.0.bin` từ [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx/releases) vào `.cache/tts`, đổi tên thành `kokoro.onnx` và `voices.bin`.

Mỗi lần đẩy lên `main`, GitHub Actions tự build và đưa bản mới lên nhánh `gh-pages`.

## Giấy phép

- **Mã nguồn:** [MIT](LICENSE).
- **Cốt truyện, lời thoại và tài liệu trong game:** [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), vì phát triển từ "SCP-087" của Zaeyde và các tài liệu [#087-I](https://scp-wiki.wikidot.com/document-087-i), [#087-II](https://scp-wiki.wikidot.com/document-087-ii), [#087-III](https://scp-wiki.wikidot.com/document-087-iii) trên SCP Wiki. Giấy phép MIT không áp dụng cho phần này.
- **Hiệu ứng âm thanh:** các bản thu CC0, nguồn từng file ghi trong [CREDITS.md](assets/sfx/CREDITS.md).
- **Thư viện:** three.js (MIT), IBM Plex (SIL OFL). Giọng nói là giọng AI, tạo bằng Kokoro (Apache 2.0).

Game do người hâm mộ làm, không chính thức, không liên kết với SCP Wiki.

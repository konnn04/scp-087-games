# 087/IV

Game kinh dị tâm lý góc nhìn bodycam, chạy ngay trên trình duyệt, dựa trên [SCP-087](https://scp-wiki.wikidot.com/scp-087).
Bạn là D-7714, người của lần Thám hiểm IV mà hồ sơ gốc ghi [DỮ LIỆU BỊ XÓA].

**Chơi: https://konnn04.github.io/scp-087-games/**

![Nhìn xuống cầu thang SCP-087 qua camera đeo người](docs/screenshot.jpg)

> Có âm thanh lớn đột ngột và hình ảnh nhấp nháy. Có thể giảm cả hai trong Cài đặt. Nên đeo tai nghe.

- Phần mở đầu và 5 phần, 3 kết thúc
- Tiếng Việt và tiếng Anh, đổi ở menu hoặc Cài đặt (giọng nói tiếng Anh)
- 4 mức đồ họa, tự chọn theo GPU, chạy được trên GPU tích hợp
- Hình khối, vật liệu và hiệu ứng âm thanh đều sinh bằng mã

## Điều khiển

| Phím | Tác dụng |
| --- | --- |
| `W A S D` | Di chuyển |
| Chuột | Nhìn |
| `Shift` | Đi nhanh |
| `E` / chuột trái | Tương tác, gắn đèn, gõ cửa |
| `F` / chuột phải | Đèn pha |
| `C` | Cúi |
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

`npm run voices` tạo lại giọng nói, chỉ chạy trên Windows và cần ffmpeg.

Mỗi lần đẩy lên `main`, GitHub Actions tự build và đưa bản mới lên nhánh `gh-pages`.

## Giấy phép

- **Mã nguồn:** [MIT](LICENSE).
- **Cốt truyện, lời thoại và tài liệu trong game:** [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), vì phát triển từ "SCP-087" của Zaeyde và các tài liệu [#087-I](https://scp-wiki.wikidot.com/document-087-i), [#087-II](https://scp-wiki.wikidot.com/document-087-ii), [#087-III](https://scp-wiki.wikidot.com/document-087-iii) trên SCP Wiki. Giấy phép MIT không áp dụng cho phần này.
- **Thư viện:** three.js (MIT), IBM Plex (SIL OFL). Giọng nói tạo bằng bộ tổng hợp giọng nói của Windows.

Game do người hâm mộ làm, không chính thức, không liên kết với SCP Wiki.

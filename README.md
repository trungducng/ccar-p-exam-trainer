# Exam Trainer

Ứng dụng tĩnh trên GitHub Pages, dùng chung một giao diện luyện thi cho nhiều chứng chỉ/môn học. HTML, CSS và JavaScript thuần; không cần build hay backend.

## Cấu trúc

- `index.html`: khung giao diện và CSS.
- `app.js`: đọc danh sách cert, tạo các tab, tải và kiểm tra JSON.
- `trainer.js`: ôn tập, thi thử, chấm điểm, đồng hồ, thống kê, ghi chú và xuất/nhập tiến độ dùng chung.
- `data/certs.json`: danh sách tab cert.
- `data/ccar-p.json`: toàn bộ 126 câu CCAR-P, giải thích tiếng Việt và liên kết domain/bài học.
- `data/ccao-f.json`: 119 câu CCAO-F (Associate Foundations), giải thích tiếng Việt và liên kết domain/bài học.
- `data/cca-f.json`: 131 câu CCA-F (Architect Foundations), giải thích tiếng Việt và liên kết chương trình CCAR-F trên trang guide. Giữ mã `CCA-F` theo nguồn.
- `data/aws-aip.json`: 136 câu AIP-C01 (AWS Generative AI Developer Professional).
- `data/aws-scs.json`: 143 câu SCS-C03 (AWS Security Specialty), gồm 7 câu dropdown nhiều dòng.

Hai bộ AWS có giải thích tiếng Việt, giữ nguyên đáp án nguồn và không gắn liên kết cert guide. Đoạn chính sách/mã nhiều dòng được tách để dễ đọc.

Câu CCAO-F số 105 giữ đáp án gốc nhưng được đánh dấu độ tin cậy thấp vì thứ tự bước trong nguồn cần kiểm chứng; ghi chú được nêu ngay trong giải thích.

## Thêm cert hoặc môn học

1. Thêm bộ đề vào `data/ten-cert.json`.
2. Thêm một mục vào mảng `certs` trong `data/certs.json`:

```json
{
  "id": "ten-cert",
  "code": "TEN-CERT",
  "title": "Tên chứng chỉ hoặc môn học",
  "file": "./ten-cert.json"
}
```

`file` là đường dẫn tương đối từ `data/certs.json`. Mỗi mục phải có `id` và `code` duy nhất. `id` dùng chữ thường, số và dấu gạch ngang; tab có địa chỉ riêng dạng `?cert=ten-cert`. `code` trong danh sách phải khớp `meta.code` trong bộ đề.

Không cần sửa mã làm bài khi thêm bộ đề dùng một trong ba dạng có sẵn: `mcq` (một/nhiều đáp án), `yesno` (nhiều dòng Có/Không), `dropdown` (nhiều ô chọn). Tự luận, kéo thả hoặc cách chấm khác cần bổ sung mã xử lý riêng.

Bộ đề tối thiểu:

```json
{
  "meta": {
    "code": "TEN-CERT",
    "title": {"en": "Tên chứng chỉ hoặc môn học"},
    "org": "Đơn vị cấp chứng chỉ",
    "pass": 70
  },
  "topics": [
    {
      "n": 1,
      "title": {"en": "Chủ đề 1"},
      "questions": [
        {
          "id": "q1",
          "n": 1,
          "topic": 1,
          "type": "mcq",
          "stem": {"en": "Question text", "vi": "Bản dịch nếu có"},
          "options": [
            {"k": "A", "t": {"en": "First option"}},
            {"k": "B", "t": {"en": "Second option"}}
          ],
          "answer": ["A"],
          "multi": false,
          "explain": {"text": "Giải thích bằng tiếng Việt."}
        }
      ]
    }
  ]
}
```

Câu `yesno` dùng `rows: [{"t":{"en":"Statement"},"a":"Y"}]`; câu `dropdown` dùng `blanks: [{"label":{"en":"Blank"},"opts":[{"en":"Option"}],"a":0}]`. Chỉ số đáp án dropdown bắt đầu từ 0. Với mcq, `answer` chứa các khóa phương án; từ hai đáp án trở lên sẽ tự hiển thị chọn nhiều.

Giữ `id` câu hỏi ổn định khi cập nhật đề; mỗi ID chỉ xuất hiện một lần trong cùng cert. ID được dùng chữ, số, `_`, `-`. ID giống nhau ở hai cert khác nhau được hỗ trợ vì tiến độ tách riêng.

Các trường tùy chọn: `code`, `afterCode`, `img`, `cite`, `conf` và `explain.key`/`explain.elim`. `guide` có thể chứa `domain`, `title`, `domainUrl`, `lesson`, `url` để hiển thị liên kết kiến thức phù hợp. Không có `guide` thì không hiển thị link của cert khác. Các chuỗi nội dung hỗ trợ HTML; chỉ dùng bộ đề từ nguồn tin cậy.

Ứng dụng cũng hỗ trợ định dạng nguồn CCAR-P ban đầu: `code`, `title`, `vendor`, `target` (tỷ lệ 0–1), `topics` (mảng tên), `questions` với `q`, `options: [{id,text}]`, `answer`, `explain`; dạng `match` có `choices`/`items` được chuyển thành yesno hoặc dropdown.

## Tiến độ và chuyển cert

Mỗi cert lưu riêng tại `localStorage["examtrainer." + code]`: đáp án, ghi chú, cờ, lịch sử và bài thi đang làm. Khóa `examtrainer.CCAR-P` được giữ nguyên nên dữ liệu cũ trên cùng địa chỉ GitHub Pages vẫn được sử dụng. Theme và ngôn ngữ dùng chung giữa các tab.

Chuyển tab tải bộ JSON được chọn; bài thi của cert trước được lưu và đồng hồ vẫn tính thời gian thực. Khi quay lại, bài thi tiếp tục hoặc tự nộp nếu đã hết giờ. Xuất, nhập và xóa tiến độ chỉ áp dụng cho cert đang chọn; không thể nhập file của cert khác. Trình duyệt bị chặn localStorage chỉ giữ tiến độ trong lần mở trang hiện tại, nên hãy xuất dữ liệu trước khi rời trang.

Tiến độ không tự chuyển giữa địa chỉ ChatGPT Sites cũ và GitHub Pages. Dùng Xuất ở trang cũ rồi Nhập ở đúng tab cert trên trang mới.

## Chạy và xuất bản

GitHub Pages: Settings → Pages → Deploy from a branch → `main` → `/(root)`.

Chạy cục bộ trong thư mục dự án:

```sh
python -m http.server 8000
```

Sau đó mở `http://localhost:8000`. Bản nhiều file dùng `fetch` để đọc JSON, vì vậy cần HTTP thay vì mở `index.html` qua `file://`. Bản HTML một file trước đây vẫn là bản độc lập đã cung cấp riêng.

## Bản tiến độ chung được xuất bản

CCAR-P có bản tiến độ JSON tại `data/progress/ccar-p.json`, được khai báo bằng `progress.file` và `progress.revision` trong `data/certs.json`. Đây là bản chụp tĩnh công khai, không phải đồng bộ trực tiếp hay cơ sở dữ liệu.

Mỗi bản có revision riêng. Lần đầu một trình duyệt gặp revision mới, ứng dụng thay phần đáp án/ghi chú/cờ và lịch sử của đúng cert bằng bản chung. Nếu đã có dữ liệu trên máy, bản gốc được sao lưu nguyên vẹn tại `localStorage["examtrainer.CCAR-P.before-snapshot." + revision]` trước khi áp dụng. Ngôn ngữ, theme và bài thi đang dở trên máy được giữ. Nếu không thể sao lưu dữ liệu hiện có, ứng dụng dừng nạp bản chung và hiển thị hướng dẫn, không ghi đè dữ liệu cũ.

Sau khi đã áp dụng cùng revision, làm thêm, nhập tiến độ hoặc xóa tiến độ chỉ tác động trình duyệt đó và vẫn được giữ qua lần tải lại. Không tự ghi dữ liệu lên GitHub. Chỉ khi có bản chung với revision mới thì trình duyệt mới nạp lại bản chung. Các cert không khai báo progress vẫn hoạt động như trước.

Để cập nhật: dùng JSON v2 từ nút Xuất tiến độ, kiểm tra `code`, thay file của đúng cert và đổi `progress.revision` sang một giá trị mới (nên gồm thời điểm xuất và mã băm nội dung). Không dùng cùng revision cho hai nội dung khác nhau. Bản JSON xuất hiện tại gồm đáp án, ghi chú, cờ và lịch sử; không chứa bài thi đang dở.

Có thể đọc lại bản sao lưu trong Developer Tools → Application → Local Storage. Nội dung sao lưu chứa `p`, `history`, `exam`, `lang`, `theme` và revision trước đó nếu có. Các bản sao lưu chỉ tồn tại trên đúng trình duyệt/thiết bị đã nạp bản mới.

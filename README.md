# Tối nay ngắm gì?

[**Mở Tối nay ngắm gì?**](https://hoangg-thien.github.io/what-shall-we-look-at-today/)

Ứng dụng xem bầu trời theo địa điểm và ngày bạn chọn. Bạn có thể so sánh dự báo 7 đêm, xem giờ ngắm hành tinh, chụp Ngân Hà và thêm sự kiện vào Google Calendar. Mọi tính toán chạy trong trình duyệt.

## Chọn một đêm để đi ngắm sao

1. Mở **Ngắm từ** và chọn thành phố, tìm địa điểm hoặc cho phép dùng GPS. Giờ hiển thị theo múi giờ của nơi quan sát.
2. Chạm vào một trong **7 đêm** để xem dự báo theo giờ. Điểm cao hơn thường thuận lợi hơn. Nếu chỉ rảnh một lúc, hãy xem khung giờ quang nhất.
3. Chọn **Lưu địa điểm**, chuyển sang nơi khác rồi mở **So sánh địa điểm**. Hai nơi được so sánh theo cùng ngày địa phương.
4. Xem thẻ Mặt Trăng và lõi Ngân Hà để chọn giờ chụp. Trong danh sách sự kiện, **Thêm vào Google Calendar** mở bản nháp để bạn xem lại giờ và đặt lời nhắc.

**Điểm ngắm sao** là trung bình trên thang 100 trong thời gian quan sát có dự báo. Mây, tầm nhìn, độ ẩm, khả năng mưa và ánh trăng đều ảnh hưởng đến điểm. Ứng dụng chưa tính ánh đèn đô thị hay vật cản ở đường chân trời. Dấu `—` có nghĩa là chưa đủ dữ liệu.

## Cài đặt và dùng ngoại tuyến

Mở trang khi có mạng và chọn **Cài đặt ứng dụng** hoặc **Thêm vào màn hình chính** trong trình duyệt hỗ trợ PWA. Sau khi tải xong, bạn có thể mở lại ứng dụng và xem các tính toán thiên văn ngay cả khi mất mạng.

- Thẻ mây và chất lượng không khí ghi giờ tải theo giờ địa phương. **Dữ liệu đã lưu** là bản gần nhất khớp với truy vấn. Khi mất mạng, ứng dụng bỏ số đo hiện tại để tránh nhầm lẫn.
- Tìm nơi mới, so sánh dự báo và mở Google Calendar cần mạng. Dữ liệu quỹ đạo ISS đã lưu được dùng tối đa 14 ngày.
- Danh sách yêu thích lưu trên trình duyệt của thiết bị. **Liên kết chia sẻ chứa tên và tọa độ địa điểm**. Nếu muốn giữ riêng vị trí nhà, hãy chọn một địa điểm công cộng gần đó trước khi chia sẻ.

## Nguồn dữ liệu

| Dữ liệu | Nguồn |
| --- | --- |
| Vị trí thiên thể, pha trăng và các sự kiện | `astronomy-engine` và [danh mục mưa sao băng](src/features/events/data/meteor-showers.json) |
| Mây, mưa, chất lượng không khí, độ cao và múi giờ | [Open-Meteo](https://open-meteo.com/) |
| Tìm kiếm và tra tên địa điểm | [Photon](https://photon.komoot.io/) với dữ liệu [OpenStreetMap](https://www.openstreetmap.org/copyright) |
| Quỹ đạo ISS | [CelesTrak](https://celestrak.org/) và `satellite.js` |

Ứng dụng không có máy chủ riêng. Trình duyệt gửi tọa độ tới dịch vụ dự báo và gửi truy vấn địa điểm tới Photon khi bạn dùng các tính năng tương ứng.

## Chạy trên máy

Dùng Node.js 24 như trên GitHub Actions.

```sh
npm ci
npm run dev
```

## Cấu trúc dự án

| Thư mục | Chức năng |
| --- | --- |
| `src/app/` | Khởi động React và kết nối các tính năng |
| `src/features/sky/` | Hành tinh, Mặt Trăng, Ngân Hà, ISS và biểu đồ quan sát |
| `src/features/events/` | Lịch thiên văn, dữ liệu mưa sao băng và liên kết Google Calendar |
| `src/features/weather/` | Mây, mưa, chất lượng không khí và thời điểm tải dữ liệu |
| `src/features/planner/` | Tóm tắt đêm, dự báo 7 đêm và so sánh địa điểm |
| `src/features/location/` | GPS, tìm kiếm, địa điểm có sẵn và yêu thích |
| `src/features/sharing/` | Tạo, đọc và chia sẻ liên kết |
| `src/lib/` | Kiểu dữ liệu, múi giờ, định dạng và nhận xét dùng chung |
| `src/hooks/`, `src/styles/` | Hook React và giao diện dùng chung |
| `src/test/` | Cấu hình Vitest và dữ liệu mẫu |
| `src/pwa/`, `public/` | Service worker, manifest và biểu tượng ứng dụng |
| `docs/` | Kế hoạch dự án |
| `.github/workflows/` | Kiểm tra và phát hành |

Mỗi tính năng gồm các thành phần giao diện, logic và bài kiểm thử đặt cạnh nhau. Xem [AGENTS.md](AGENTS.md) để biết quy ước và các hàm chính.

## Kiểm tra trước khi phát hành

```sh
npm test
npm run lint
npm run build
npm run preview
```

Khi đẩy lên `main`, GitHub Actions chạy lại các bước kiểm tra, đặt `VITE_BASE` theo tên kho mã và triển khai thư mục `dist/` lên GitHub Pages. Để kiểm tra chế độ ngoại tuyến, dùng bản preview sau khi build.

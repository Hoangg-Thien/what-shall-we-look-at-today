# Plan: "Tối nay ngắm gì?" — web app thiên văn

Đây là kế hoạch ban đầu. Xem [README](../README.md) để biết cấu trúc hiện tại và cách chạy dự án.

## Quyết định đã chốt
- Web app tĩnh, mọi tính toán chạy trong trình duyệt, không có backend. Deploy lên GitHub Pages.
- Vite + React + TypeScript + Tailwind, giống cấu trúc repo `my-portfolio` (Vite 8, React 19, TS, Tailwind 3), dùng npm.
- Giao diện tiếng Việt, giờ theo múi giờ máy (mặc định Asia/Ho_Chi_Minh).
- MVP gồm: **hành tinh + Mặt Trăng**, **dự báo mây**, **lịch sự kiện**. Phần ISS để sau MVP.

## Thư viện và nguồn dữ liệu (đều miễn phí, không cần API key)
- `astronomy-engine` (npm): vị trí hành tinh và Mặt Trăng, giờ mọc/lặn, pha trăng (`MoonPhase`, `SearchMoonQuarter`), độ cao/phương vị (`Horizon`), độ sáng (`Illumination`), thời điểm hoàng hôn thiên văn (`SearchAltitude` −18°), nguyệt thực (`SearchLunarEclipse`), nhật thực (`SearchLocalSolarEclipse`), hành tinh gần nhau (tự quét góc lệch giữa các cặp).
- Open-Meteo Forecast API: lấy theo giờ `cloud_cover`, `cloud_cover_low/mid/high`, `visibility`, `relative_humidity_2m`, đặt `timezone=auto`.
- Open-Meteo Geocoding API: tìm thành phố theo tên. Ngoài ra có `navigator.geolocation` và sẵn vài thành phố: TP.HCM, Hà Nội, Đà Nẵng, Đà Lạt.
- Mưa sao băng: file JSON tĩnh liệt kê các trận lớn (Quadrantids, Lyrids, Eta Aquariids, Perseids, Orionids, Leonids, Geminids…) gồm ngày đỉnh, ZHR, tọa độ điểm phát xạ (RA/Dec).

## Chia task
**Task 0 — Claude làm (nền móng, phải xong trước):** scaffold Vite React TS + Tailwind + Vitest + ESLint. Định nghĩa các kiểu dữ liệu chung trong `src/lib/types.ts` (`Location`, `NightWindow`, `PlanetVisibility`, `MoonInfo`, `SkyEvent`, `CloudHour`). Viết `AGENTS.md` và workflow deploy lên Pages. Commit lên `main`.

**Sau đó giao Codex chạy song song, mỗi task một nhánh/PR:**
1. **Bầu trời đêm nay** (`features/sky/sky.ts`)
   - Tính khoảng đêm tối thật sự (từ hoàng hôn thiên văn đến bình minh thiên văn).
   - Với Sao Thủy, Kim, Hỏa, Mộc, Thổ: giờ mọc/lặn, độ cao cao nhất trong đêm, hướng, độ sáng, có thấy được không (cao hơn 10° khi trời đã tối).
   - Mặt Trăng: pha, % được chiếu sáng, giờ mọc/lặn.
   - Test bằng Vitest với các mốc đã biết (ví dụ ngày trăng tròn, giờ Mặt Trời lặn ở TP.HCM).
2. **Lịch sự kiện** (`features/events/events.ts`, `meteors.ts`): các sự kiện trong 60 ngày tới, gồm trăng mới/trăng tròn, nguyệt thực, nhật thực nhìn thấy tại chỗ, hành tinh gần nhau (dưới 3°), mưa sao băng (kèm % trăng sáng đêm đỉnh để biết dễ ngắm hay không). Test: Geminids 2026 rơi vào ngày 13–14/12, và các ngày nguyệt thực đã biết.
3. **Dự báo mây** (`features/weather/openMeteo.ts`)
   - Lấy dữ liệu theo giờ, chỉ giữ các giờ trong khoảng đêm tối.
   - Tính điểm quang đãng 0–100 cho mỗi giờ, rồi chọn ra cửa sổ ngắm đẹp nhất.
   - Test với dữ liệu giả (mock fetch).
4. **Vị trí** (`features/location/*`, `LocationPicker`): lấy GPS, tìm theo tên, dùng thành phố có sẵn, lưu vào localStorage.
5. **Giao diện** (`features/*`, `app/App.tsx`)
   - Làm phần tóm tắt "Đêm nay" trước, rồi đến thẻ hành tinh và Mặt Trăng, dải mây theo giờ, danh sách sự kiện.
   - Theme tối, đỏ dịu để không làm lóa mắt khi đang ở ngoài trời. Ưu tiên giao diện điện thoại.
   - Dùng dữ liệu giả theo `types.ts` để làm song song được với task 1–4.

**Task 6 — Claude làm (sau khi merge):** ghép dữ liệu thật vào giao diện, review từng PR (`/code-review`), sửa lỗi lệch nhau giữa các phần, deploy.

Sau MVP: theo dõi ISS (satellite.js + TLE từ CelesTrak), PWA dùng offline, bot Telegram.

## Kiểm tra
- `npm test` (Vitest): các hàm thiên văn phải khớp số liệu tham chiếu, lệch không quá ±2 phút với giờ mọc/lặn và ±0.5° với độ cao. Đối chiếu bằng Stellarium hoặc timeanddate.com.
- `npm run build` không có lỗi TS. `npm run lint` sạch.
- `npm run dev` rồi mở bằng Playwright:
  - Chọn TP.HCM, ngày 14/12/2026: phải thấy Geminids trong danh sách sự kiện, pha trăng lưỡi liềm đầu tháng, và dải mây có dữ liệu.
  - Kiểm tra cả khổ màn hình điện thoại.
- Push lên `main` thì GitHub Action deploy, sau đó mở link Pages kiểm tra lần cuối.

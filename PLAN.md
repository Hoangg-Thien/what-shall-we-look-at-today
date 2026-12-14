# Plan: "Tối nay ngắm gì?" — web app thiên văn

## Context
Bạn đang mê thiên văn và muốn có một app trả lời câu hỏi "tối nay ở chỗ tôi ngắm được gì, trời có quang không". App cũng là dịp tận dụng đợt Codex (GPT-6.3 Astra) được tăng hạn mức: plan chia thành các task độc lập, spec rõ ràng để giao Codex chạy song song. Claude lo phần scaffold, review và kiểm tra.

- Repo: `/run/media/thien/Data Disk/what-shall-we-loot-at-today` (remote `github.com/Hoangg-Thien/what-shall-we-loot-at-today`, branch `main`, hiện chỉ có README + 1 commit)
- Lưu ý: tên repo đang là "loot" chứ không phải "look". Nếu muốn đổi tên thì nên đổi trước khi cấu hình GitHub Pages, vì base path phụ thuộc vào tên repo.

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

## Cấu trúc
```
src/
  lib/astro/        # hàm thuần, không phụ thuộc React → test được
    sky.ts          # getNightWindow, getPlanetsTonight, getMoonInfo
    events.ts       # getUpcomingEvents (pha trăng, thực, hành tinh gần nhau, sao băng)
    meteors.ts + data/meteor-showers.json
    format.ts       # định dạng phương vị ("Đông Bắc"), giờ, độ sáng
  lib/weather/openMeteo.ts   # fetchCloudForecast, tính điểm "trời quang" cho từng giờ
  lib/location/     # geolocation, geocoding, lưu vào localStorage
  components/       # LocationPicker, TonightSummary, PlanetCard, MoonCard, CloudTimeline, EventList
  App.tsx
.github/workflows/deploy.yml
AGENTS.md          # hướng dẫn cho Codex: lệnh, quy ước, ranh giới module
```

## Chia task
**Task 0 — Claude làm (nền móng, phải xong trước):** scaffold Vite React TS + Tailwind + Vitest + ESLint. Định nghĩa các kiểu dữ liệu chung trong `src/lib/types.ts` (`Location`, `NightWindow`, `PlanetVisibility`, `MoonInfo`, `SkyEvent`, `CloudHour`). Viết `AGENTS.md` và workflow deploy lên Pages. Commit lên `main`.

**Sau đó giao Codex chạy song song, mỗi task một nhánh/PR:**
1. **Bầu trời đêm nay** (`lib/astro/sky.ts`)
   - Tính khoảng đêm tối thật sự (từ hoàng hôn thiên văn đến bình minh thiên văn).
   - Với Sao Thủy, Kim, Hỏa, Mộc, Thổ: giờ mọc/lặn, độ cao cao nhất trong đêm, hướng, độ sáng, có thấy được không (cao hơn 10° khi trời đã tối).
   - Mặt Trăng: pha, % được chiếu sáng, giờ mọc/lặn.
   - Test bằng Vitest với các mốc đã biết (ví dụ ngày trăng tròn, giờ Mặt Trời lặn ở TP.HCM).
2. **Lịch sự kiện** (`lib/astro/events.ts`, `meteors.ts`): các sự kiện trong 60 ngày tới, gồm trăng mới/trăng tròn, nguyệt thực, nhật thực nhìn thấy tại chỗ, hành tinh gần nhau (dưới 3°), mưa sao băng (kèm % trăng sáng đêm đỉnh để biết dễ ngắm hay không). Test: Geminids 2026 rơi vào ngày 13–14/12, và các ngày nguyệt thực đã biết.
3. **Dự báo mây** (`lib/weather/openMeteo.ts`)
   - Lấy dữ liệu theo giờ, chỉ giữ các giờ trong khoảng đêm tối.
   - Tính điểm quang đãng 0–100 cho mỗi giờ, rồi chọn ra cửa sổ ngắm đẹp nhất.
   - Test với dữ liệu giả (mock fetch).
4. **Vị trí** (`lib/location/*`, `LocationPicker`): lấy GPS, tìm theo tên, dùng thành phố có sẵn, lưu vào localStorage.
5. **Giao diện** (`components/*`, `App.tsx`)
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

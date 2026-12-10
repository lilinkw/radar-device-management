# Đặc tả UI/UX quản lý thiết bị và bảo trì đài radar

**Phạm vi:** MVP 5 ngày · **Ngôn ngữ giao diện:** tiếng Việt · **Cập nhật:** 10/12/2026

- [Chín màn hình chính](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=3-35) · [Hộp thoại thao tác](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=8-141) · [Biểu mẫu và kết quả bảo trì](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=8-142)
- [Thành phần dùng chung](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=3-36) · [Trạng thái điều khiển](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=11-456) · [Phản hồi và lỗi](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=10-236) · [Trạng thái màn hình](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=10-609)
- Prototype gồm [duyệt màn hình](https://www.figma.com/proto/hjDNmnCZXK1sddvKKwLBz0?node-id=3-93&starting-point-node-id=3%3A93&scaling=scale-down), [chuyển và tháo khối](https://www.figma.com/proto/hjDNmnCZXK1sddvKKwLBz0?node-id=10-915&starting-point-node-id=10%3A915&scaling=scale-down) và [tạo và xử lý lịch bảo trì](https://www.figma.com/proto/hjDNmnCZXK1sddvKKwLBz0?node-id=3-595&starting-point-node-id=3%3A595&scaling=scale-down)
- [Thiết kế Figma ban đầu và các luồng đối chiếu](https://www.figma.com/design/adkddEznNmfpPhQwkiNrOW?node-id=6-2010)
- [Bối cảnh nghiệp vụ](PROJECT_CONTEXT.md), [định hướng thiết kế](DESIGN_DIRECTION.md), [thiết kế kỹ thuật v0.3](TECHNICAL_DESIGN.md)

`PROJECT_CONTEXT.md` là chuẩn nghiệp vụ. `DESIGN_DIRECTION.md` quy định nền tảng triển khai. Dùng bảng màu, bố cục và thành phần trong đặc tả này cùng Figma đã duyệt khi triển khai giao diện. `TECHNICAL_DESIGN.md` §0.2 quy định hợp đồng API hiện hành. Các màn hình dùng dữ liệu minh họa.

## 1. Kiến trúc thông tin

| Điều hướng | Đường dẫn React | Màn hình và thành phần |
| --- | --- | --- |
| Tổng quan | `/` | [SCR-01](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=3-93). Dải tiêu đề xanh đậm có họa tiết radar và nút Mở kho khối. Năm thẻ chỉ số cho số đài, tổng khối và ba phân loại trên kho lẫn các tủ. Bảng phân bố theo nhãn có biểu đồ vòng theo phân loại. |
| Quản lý khối | `/blocks/` | [SCR-02](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=3-237). Input tìm mã/tên, Select trạng thái và ba nút vị trí Trong kho mặc định / Đã lắp đặt / Tất cả. Table gồm mã, tên, Badge trạng thái, vị trí, thao tác. Khối đã lắp hiện đài / tủ / vị trí. |
| Quản lý đài radar | `/towers/` → `/towers/{id}/` → `/cabinets/{id}/` | [SCR-03](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=7-88), [SCR-04](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=7-199), [SCR-05A](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=3-373). Mỗi đài có một thẻ lớn hiển thị mã, tên, số tủ, Xem chi tiết, Chỉnh sửa và Xóa. Chi tiết đài hiện toàn bộ tủ theo `display_order` cùng sức chứa và số vị trí theo trạng thái. Chi tiết tủ hiện mọi vị trí theo số thứ tự, khối, mã, trạng thái và thao tác. |
| Quản lý bảo trì | `/maintenance/` → `/maintenance/{id}/` | [SCR-06](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=3-595) lịch tháng FullCalendar. [SCR-07](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=7-294) tạo/chỉnh sửa; [SCR-08](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=7-403) chi tiết, hoàn thành, hủy. |
| Quản lý trạng thái | `/statuses/` | [SCR-09](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=7-489) gồm tên, phân loại, màu, số khối, cờ Mặc định và thao tác. |

Ở khung 1440 × 900, sidebar xanh đậm rộng 232 px, header cao 61 px, lề nội dung 30 px. Mục đang chọn có nền xanh sáng hơn, vạch trái và chữ đậm. Breadcrumb giữ thứ bậc đài → tủ. Đặt một thao tác chính theo ngữ cảnh cạnh tiêu đề, rồi đến bộ lọc, chỉ số hoặc dữ liệu. Duy trì bộ lọc trong URL khi quay lại danh sách. Khi thiếu chỗ, đưa thao tác phụ hoặc phá hủy vào DropdownMenu có tên rõ ràng. Kiểm tra thêm 1366 × 768, chiều rộng 1280 và 1920 × 1080. Tại cửa sổ hẹp giảm lề nội dung xuống 16 px và cuộn ngang trong vùng bảng hoặc lịch. Hộp thoại cao cuộn phần thân và giữ các nút chân hộp thoại truy cập được.

Danh sách đài rộng có ba cột thẻ. Lưới chuyển thành hai cột khi vùng nội dung rộng tối đa 960 px và một cột khi rộng tối đa 635 px. Thẻ cao tối thiểu 254 px, có tên 23 px và số tủ 29 px. Bấm thân thẻ hoặc dùng liên kết **Xem chi tiết** để mở đài. **Chỉnh sửa** và **Xóa** mở hộp thoại riêng. Rê chuột làm hiện nền chuyển từ trắng sang xanh và tím nhạt, cùng bóng nhẹ. Focus bàn phím dùng cùng nền và có vòng focus rõ ràng. Chế độ giảm chuyển động giữ các chỉ báo màu và tắt chuyển động.

## 2. Luồng thao tác

### FLW-01 · Trình diễn kiểm kê và bảo trì

1. Tổng quan → **Mở kho khối** → **Thêm khối** → thêm Khối RF-01 đang hoạt động. Kho mặc định hiển thị bản ghi mới.
2. **Quản lý đài radar** → **Thêm đài radar** → nhập Đài radar Bắc → mở chi tiết đài → **Thêm tủ**, tạo Tủ A01 với 6 vị trí → **Xem vị trí**.
3. **Thêm khối mới** tại vị trí 02 → ghi nhận Khối nguồn A01 đang hỏng. **Lắp từ kho** tại vị trí 01 → lắp Khối RF-01. **Cập nhật trạng thái** → Hỏng. Vị trí 01 vẫn có khối.
4. **Thay thế** ở vị trí 01 → chọn Khối RF-02 đang hoạt động → **Xác nhận thay thế**. Khối RF-01 về kho, vẫn hỏng. **Kiểm tra khối về kho** → kiểm tra tên/vị trí/trạng thái → **Đối chiếu tổng kiểm kê**.
5. **Mở lịch bảo trì** → **Tạo lịch bảo trì** cho Đài radar Bắc và Đài radar Nam, do Nguyễn Minh An phụ trách, từ 15/12/2026 08:30 đến 17/12/2026 16:00. **Lưu lịch bảo trì**, sau đó bấm sự kiện → **Hoàn thành** → **Lưu kết quả** → mở lại sự kiện đã hoàn thành và đọc kết quả.

| Mốc | Trong kho | Đã lắp | Hoạt động | Hỏng | Khác | Tổng |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Bắt đầu | 3 | 0 | 1 | 1 | 1 | 3 |
| Tạo RF-01 trong kho | 4 | 0 | 2 | 1 | 1 | 4 |
| Ghi nhận khối nguồn hỏng tại 02 | 4 | 1 | 2 | 2 | 1 | 5 |
| Lắp RF-01 vào 01 | 3 | 2 | 2 | 2 | 1 | 5 |
| Đổi RF-01 sang Hỏng | 3 | 2 | 1 | 3 | 1 | 5 |
| Thay RF-01 bằng RF-02 | 3 | 2 | 1 | 3 | 1 | 5 |

FLW-02: tại [SCR-05D](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=10-915), **Chuyển khối** từ 01 đến 03 hoặc **Tháo về kho** ở vị trí 02. Đây là hai nhánh độc lập sau thay thế. Tiêu chí: vị trí nguồn trống sau chuyển, khối tháo giữ nguyên trạng thái, tổng vẫn bằng 5.

FLW-03: chỉnh sửa/đổi lịch bằng form đầy đủ, xem [lịch sau đổi](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=10-2219), hủy bằng AlertDialog và giữ sự kiện trong lịch. Khi ghi nhận hồi cứu, chọn `DONE` ngay trong form tạo, có thể nhập kết quả thủ công ngay lúc tạo. Thử từng nhánh từ mốc lịch đã tạo.

## 3. Danh mục thao tác và quy tắc

| Mã | Giao diện, dữ liệu và xác nhận | Điều kiện và kết quả |
| --- | --- | --- |
| MOD-01/02/03 | Dialog tạo/sửa khối. Tên và trạng thái bắt buộc. Sửa tên/trạng thái tại mọi vị trí, gồm đánh dấu đã sửa trong kho bằng trạng thái Hoạt động. AlertDialog xóa ghi rõ tên và hậu quả vĩnh viễn. | Tên duy nhất sau trim/NFC, phân biệt hoa thường. Thêm vào kho tăng tổng 1, xóa giảm 1. Chỉ xóa được khối ở kho; khối đã lắp cần tháo trước. |
| MOD-04/05/06 | Dialog thêm/sửa tên đài. AlertDialog xóa hiển thị số tủ, vị trí và khối bị ảnh hưởng. STA-01 cho đài có lịch liên kết. | Xóa đài không liên kết sau khi trả khối về kho và xóa tủ/vị trí trong một giao dịch. Đài có bất kỳ lịch liên kết nào bị chặn trước mọi thay đổi. |
| MOD-07/08/09 | Tạo tủ với tên và sức chứa nguyên ≥1. Sửa tên và thay sức chứa qua hai form. | Tạo các vị trí 1…N và thêm cuối thứ tự vật lý. Tăng sức chứa bằng cách thêm vị trí ở cuối. Giảm chỉ khi mọi vị trí cao hơn mức mới đều trống. Giữ số và ID của vị trí còn lại; STA-02. |
| MOD-10/11/12 | Chuyển tủ chọn đài khác đang quản lý. Xóa tủ dùng AlertDialog nêu số vị trí và khối sẽ trả về kho. Thao tác khác gồm đổi tên, chuyển và xóa. | Tủ chuyển cùng mọi vị trí và khối, kể cả khối hỏng; thêm cuối thứ tự tủ đích. Xóa tủ trả tất cả khối về kho, giữ trạng thái, rồi xóa vị trí/tủ trong một giao dịch. |
| MOD-13 | Tạo trực tiếp tại vị trí trống. Hiển thị đài, tủ, số vị trí, tên và trạng thái. | Một bản ghi vật lý mới với bất kỳ trạng thái hợp lệ, kể cả Hỏng. Tăng tổng 1. |
| MOD-14 | Lắp khối từ kho. Hiện vị trí đích và bộ chọn tìm kiếm theo mã/tên. | Chỉ khối trong kho thuộc `WORKING` vào vị trí trống. Người vận hành kiểm tra tương thích. |
| MOD-15 | Sửa tên hoặc cập nhật trạng thái tại vị trí. | Mọi trạng thái hợp lệ; khối nằm nguyên vị trí. |
| MOD-16 | Thay thế. Hiện khối cũ/về kho, khối mới/vào cùng vị trí và trạng thái từng khối. Một nút xác nhận, một lần POST. | Khối vào là `WORKING` trong kho; khối ra bất kỳ, gồm hoạt động. Giữ ID, trạng thái, tổng khối. Nếu hết khối đủ điều kiện, STA-03 và giữ lựa chọn tháo. |
| MOD-17 | Tháo về kho. AlertDialog ghi vị trí và cảnh báo tủ có thể hoạt động không chính xác sau tháo. | Chấp nhận khối đang lắp với mọi trạng thái; trở về kho, giữ trạng thái và tổng. |
| MOD-18 | Chuyển khối. Hiện nguồn, chọn đài → tủ → vị trí đích. Khi đổi đài/tủ, xóa lựa chọn con cũ. | Chỉ khối đang lắp có phân loại `WORKING`, đến vị trí trống khác cùng tủ, khác tủ hoặc khác đài. Mọi điều kiện kiểm lại phía máy chủ. |
| SCR-07 / SCR-08 / MOD-19 | Form bảo trì gồm danh sách Checkbox nhiều đài, một người phụ trách nhập tay, bắt đầu/kết thúc, Select trạng thái, Textarea mô tả/kết quả. Chi tiết hiện đủ các đài, người, thời gian, trạng thái, mô tả, kết quả. Hủy thông qua AlertDialog. | ≥1 đài; chủ trì và cả hai mốc thời gian bắt buộc; kết thúc sau bắt đầu. Mô tả/kết quả tùy chọn theo D5. Hoàn thành qua hộp thoại kết quả riêng, giữ nguyên lịch và các đài đã lưu. Tạo và chỉnh sửa vẫn dùng biểu mẫu đầy đủ. Hủy qua `status=CANCELLED`. Dữ liệu bảo trì không thay đổi kiểm kê. |
| MOD-20/21/22 | Tên nhãn, Select phân loại, input màu và Badge xem trước. Khi xóa hiển thị số khối bị ảnh hưởng và tên nhãn mặc định nhận các khối. | `isDefault` khóa phân loại OTHER và xóa; được đổi tên/màu. Các nhãn khác được đổi phân loại; thống kê và điều kiện thao tác cập nhật ngay. Xóa trạng thái chuyển khối sang mặc định trong một giao dịch, không di chuyển khối. |

**Quy tắc hiển thị.** `WORKING`, `BROKEN`, `OTHER` lần lượt hiện Hoạt động, Hỏng, Khác trong bộ chọn phân loại; cột trạng thái hiện tên nhãn cấu hình. Ô trống dùng chữ **Trống** và dấu gạch ở cột tên/mã. Tổng vật lý = trong kho + đã lắp = hoạt động + hỏng + khác. Sức chứa = các vị trí có khối + các vị trí trống. Chỉ tạo hoặc xóa bản ghi khối làm đổi tổng vật lý.

**Lịch tháng.** Dùng FullCalendar React `dayGridMonth`, locale `vi` đóng gói cục bộ, nút tháng trước/sau và Hôm nay. Một sự kiện cho mỗi mã bảo trì dù có nhiều đài, hỗ trợ nhiều ngày/timed và cùng một chi tiết khi bấm bất kỳ đoạn hiển thị nào. Mỗi sự kiện hiển thị giờ (nếu có), nhãn trạng thái và tên. Dải màu bên trái và chú giải dùng cùng ngữ nghĩa: `SCHEDULED` Đã lên lịch/xanh lam, `IN_PROGRESS` Đang thực hiện/hổ phách, `DONE` Hoàn thành/xanh lá, `CANCELLED` Đã hủy/xám. Ô hôm nay có nền xanh nhạt và số ngày trong vòng xanh đậm. Giữ cả sự kiện đã hoàn thành/đã hủy. Dùng `dd/MM/yyyy`, `HH:mm`, múi giờ `Asia/Ho_Chi_Minh` trên máy demo do cấu hình `timeZone="local"` hiện tại. Dùng dữ liệu ISO nhận từ feed cho lịch; không diễn giải lại chuỗi ngày định dạng trong payload chi tiết. Giữ quy ước thời điểm kết thúc loại trừ của FullCalendar, kiểm thử sự kiện qua nửa đêm.

## 4. Ánh xạ API đang chạy

Các đường dẫn dưới đây tương đối với `/api`, có dấu `/` cuối. Dùng GET cho trang và siêu dữ liệu form; POST `FormData` tới đúng URL form, với trường ẩn `csrfmiddlewaretoken` từ `csrf` trong dữ liệu GET. Định dạng trang `{screen, props, messages}`; form thêm `csrf`, với `props.fields`, `props.errors`, `props.title`, `props.back`, `props.note`. Dùng ID/giá trị lựa chọn do form cung cấp và giữ tên trường gốc. Form metadata có giá trị, kiểu widget, các điều kiện, lựa chọn và lỗi.

| Màn hình / thao tác | Đường dẫn | Dữ liệu gửi |
| --- | --- | --- |
| Tổng quan | `GET /` | — |
| Kho | `GET /blocks/?location=storage\|installed\|all&q=…&status=…` | `status` là ID. Bỏ lọc để dùng mặc định `storage`. |
| Khối | `/blocks/new/`, `/blocks/{id}/edit/`, `/blocks/{id}/delete/` | `name,status` cho thêm/sửa; thông tin xác nhận lấy từ GET biểu mẫu xóa. |
| Đài | `GET /towers/`, `GET /towers/{id}/`; `/towers/new/`, `/towers/{id}/edit/`, `/towers/{id}/delete/` | `name` cho thêm/sửa. |
| Tủ | `GET /cabinets/{id}/`; `/towers/{id}/cabinets/new/`; `/cabinets/{id}/edit/`, `/cabinets/{id}/resize/`, `/cabinets/{id}/transfer/`, `/cabinets/{id}/delete/` | Lần lượt `name,capacity` khi tạo, `name` khi đổi tên, `capacity` khi đổi sức chứa, `tower` khi chuyển. |
| Tạo tại vị trí | `/slots/{id}/create-block/` | `name,status`. |
| Lắp tại vị trí | `/slots/{id}/install/` | `block`. Dùng choices của GET form cho khối đủ điều kiện, tìm ngay trên choices. |
| Tháo khỏi vị trí | `/slots/{id}/remove/` | `expected` (ID khối có mặt tại thời điểm mở form). |
| Thay thế tại vị trí | `/slots/{id}/replace/` | `expected,block`. Giữ cả hai ID trong một POST. |
| Chuyển khỏi vị trí | `/slots/{id}/transfer/` | `expected,destination`. Chọn ID vị trí đích từ choices của form; dùng dữ liệu đài/tủ để tổ chức giao diện nếu cần. |
| Lịch và chi tiết | `GET /maintenance/`, `GET /maintenance/{id}/`, `GET /maintenance/events/?start={ISO}&end={ISO}` | Feed nhận range có timezone, trả mảng sự kiện. Range sai trả 400. |
| Tạo / chỉnh sửa | `/maintenance/new/`, `/maintenance/{id}/edit/` | `towers` lặp lại từng ID, `owner_name,start_time,end_time,status,description,result`. Gửi `datetime-local` không offset, máy chủ áp múi giờ Việt Nam. |
| Hoàn thành kèm kết quả | `/maintenance/{id}/edit/?mode=complete` | Gửi `result`. Máy chủ lưu trạng thái DONE và kết quả, giữ nguyên lịch và các đài. |
| Đổi trạng thái hoặc hủy lịch | `/maintenance/{id}/status/` và `/maintenance/{id}/status/?mode=cancel` | Đổi trạng thái gửi `status`. Hộp thoại hủy gửi xác nhận; máy chủ lưu CANCELLED và giữ bản ghi. |
| Trạng thái khối | `GET /statuses/`; `/statuses/new/`, `/statuses/{id}/edit/`, `/statuses/{id}/delete/` | `name,classification,color` cho thêm/sửa. Dùng `isDefault` từ dữ liệu máy chủ. |

200 POST trả `{redirectTo}`. Dùng React Router điều hướng và tải lại. Khi tạo lịch từ lịch tháng, quay lại tháng đang xem để mở sự kiện vừa tạo. Khi dialog phủ trên trang, giữ URL/đường dẫn quay lại cho deep link và phục hồi bộ lọc khi phù hợp với đích API. 422 có thể gồm lỗi trường, lỗi nghiệp vụ, xung đột hoặc khóa DB; giữ dữ liệu nhập hợp lệ và hiển thị lỗi Việt hóa từ form. 404 hoặc 403/405 HTML mặc định cần màn lỗi thân thiện. Đọc lại dữ liệu nếu không biết kết quả lần gửi; tránh tự gửi lại thao tác ghi. Dữ liệu vị trí khối hiện là chuỗi định dạng hoặc `null`; tên dữ liệu có camelCase lẫn snake_case. API `/api/v1/`, hợp đồng JSON writes, CSRF bootstrap riêng và mã lỗi chuẩn hóa còn là đề xuất. Chỉ chuyển hợp đồng khi cả Django, React và kiểm thử được cập nhật cùng nhau.

## 5. Hệ thống thiết kế

| Thành phần Figma | Ánh xạ frontend |
| --- | --- |
| CMP-01 Button | Button `default`, `outline`, `secondary`, `destructive`; hover, focus-visible, disabled, submitting. Biểu tượng điều hướng/thao tác dùng Lucide React 20/16 px và accessible name. |
| CMP-02 Badge | Badge có nhãn, biến thể tình trạng và lịch. Dùng swatch màu tùy chỉnh với văn bản trung tính dễ đọc. |
| CMP-03 Input | Input, Field, Label, Select, Textarea và native date/time hoặc color input. Nhãn luôn hiện; `aria-invalid` và `aria-describedby` nối lỗi và trợ giúp. Khoảng cách trường 16 px. |
| CMP-04 SidebarMenuButton | Sidebar, SidebarInset, Breadcrumb và Separator; active có nền và chữ, thêm `aria-current="page"`. |
| CMP-05 Card | Nền nhạt và dải màu trên cùng theo ngữ nghĩa. Số tabular, cùng đường chân chữ giữa các thẻ. Bảng có tiêu đề nền xanh nhạt và hàng xen kẽ nhẹ. Tô nền hồng nhạt và vạch trái cho vị trí chứa khối hỏng, kèm nhãn Hỏng. |
| CMP-06 Checkbox và CMP-07 Textarea | Danh sách nhiều đài với hai trạng thái chọn; trường văn bản nhiều dòng cho mô tả và kết quả. |
| CMP-08 Biểu tượng Lucide | Điều hướng và tiêu đề dùng biểu tượng 20 px. Tiêu đề trang và hộp thoại đặt biểu tượng trong nền accent 32 px. Hàng dữ liệu dùng biểu tượng 16 px cạnh tên hoặc vị trí. Giữ nhãn tiếng Việt và ẩn biểu tượng trang trí khỏi trình đọc màn hình. |
| [CMP-09 Thẻ đài radar](https://www.figma.com/design/hjDNmnCZXK1sddvKKwLBz0?node-id=11-456) | Thẻ danh sách có biểu tượng tím, mã đài, tên, số tủ và nút thao tác. Có mẫu mặc định, rê chuột và focus bàn phím. |
| Mẫu thao tác | Dialog 560 px, AlertDialog và hộp thoại thao tác tủ 440 px, chi tiết và hoàn thành bảo trì 600 px, tạo/chỉnh sửa bảo trì 680 px. Hộp thoại tìm và chọn khối hoạt động, Checkbox cho nhiều đài. Hiện lỗi tại trường hoặc đầu biểu mẫu. Chỉ hiện thông báo xác nhận sau khi API lưu thành công. |

**Màu giao diện.** Ánh xạ vào biến ngữ nghĩa của shadcn/Tailwind và bộ biến **Radar · Màu giao diện** trong Figma.

| Vai trò | Giá trị |
| --- | --- |
| Nền trang / nền bảng và hộp thoại / chữ | `#F2F5FC` / `#FFFFFF` / `#14233D` |
| Chữ phụ / đầu bảng / hàng xen kẽ | `#4E5F79` / `#EEF3FD` / `#F8FAFF` |
| Viền phân cách / viền điều khiển | `#D9E2F0` / `#8493AC` |
| Nút chính / rê chuột / chữ trên nút chính / vòng focus | `#2348CD` / `#1E3DAD` / `#FFFFFF` / `#254CD9` |
| Sidebar / chữ / mục đang chọn / vạch mục đang chọn | `#111F3A` / `#C6D3ED` / `#2B3D6E` / `#9DB5FF` |
| Dải tiêu đề Tổng quan / chữ phụ trên dải | `#142650` → `#263F99` / `#DCE6FF` |
| Thao tác phá hủy nhẹ / chữ / xác nhận phá hủy / chữ xác nhận | `#FFE9EC` / `#962642` / `#962642` / `#FFFFFF` |

| Ngữ nghĩa | Nền | Chữ | Điểm nhấn |
| --- | --- | --- | --- |
| Xanh lam · Tổng khối, sức chứa, đã lên lịch | `#E8F0FF` | `#223F9C` | `#315CDD` |
| Tím · Đài radar, biểu tượng tủ và quản lý trạng thái | `#F1EAFE` | `#553197` | `#7945C8` |
| Xanh lá · Hoạt động, hoàn thành, xác nhận thành công | `#E0F5EB` | `#125539` | `#148054` |
| Hồng đỏ · Hỏng, lỗi và cảnh báo phá hủy | `#FFE9EC` | `#962642` | `#C44763` |
| Hổ phách · Đang thực hiện, cảnh báo và điều kiện chưa đạt | `#FFF1D7` | `#784200` | `#A45D14` |
| Xanh xám · Khác, trống, đã hủy | `#ECF0F7` | `#445575` | `#7083A8` |

Nhãn và biểu tượng phân biệt **Trống** với trạng thái **Khác** và **Đã hủy** dù dùng chung nền. Màu do người dùng cấu hình hiển thị bằng chấm màu riêng, cùng tên nhãn và cặp nền/chữ theo phân loại. Bảng và biểu đồ Tổng quan cùng lấy dữ liệu phân loại từ máy chủ. Khi tổng bằng 0, biểu đồ vòng trung tính hiển thị 0 và bảng vẫn hiển thị số đếm thực tế.

**Kích thước và kiểu chữ.** Figma dùng Inter. Ứng dụng dùng font hệ thống cục bộ `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif` và kiểm dấu tiếng Việt trên máy demo. Tỷ lệ desktop theo px gồm 38/46 cho tiêu đề Tổng quan, 30/38 cho tiêu đề trang, 17/25 cho mục, 31/38 cho số liệu, 14/20 cho nội dung, và 12/17 cho nhãn. Điều khiển cấp trang cao 44 px, nút trong hàng 32–34 px, hàng dữ liệu khoảng 51–58 px. Dùng bo 6–8 px cho nhãn/nút, 12 px cho thẻ/bảng và 14 px cho dải Tổng quan. Dùng CSS variables shadcn/Tailwind, chẳng hạn `bg-background`, `text-foreground`, `border-border` và `focus-visible:ring-ring`.

## 6. Trạng thái tương tác, lỗi và khả năng tiếp cận

| Trạng thái | Hành vi và thông báo |
| --- | --- |
| Rỗng, không có kết quả | Với kho rỗng hiện “Chưa có khối trong kho” và nút thêm. Với tra cứu rỗng hiện “Không tìm thấy khối phù hợp” và thao tác xóa bộ lọc. Tủ vẫn hiện tất cả vị trí trống. |
| Tải / đang lưu | Skeleton giữ bố cục. Nút “Đang lưu…” bị khóa trong khi gửi, vùng trạng thái `aria-live`. Giữ dialog mở nếu lỗi. Làm mới trang liên quan sau thành công, gồm kho, đài/tủ, tổng quan, trạng thái hoặc lịch tùy nghiệp vụ. |
| Tên trùng | “Tên khối đã tồn tại. Vui lòng nhập tên khác.” Lỗi tại trường tên. |
| Vị trí bận / dữ liệu cũ | “Vị trí này đã có khối được lắp đặt. Vui lòng chọn vị trí trống.” Khi `expected` thay đổi: “Dữ liệu đã thay đổi. Vui lòng tải lại và thử lại.” Tải lại trước khi xác nhận. |
| Không đủ điều kiện / không có khối | “Chỉ khối thuộc phân loại Hoạt động mới có thể lắp đặt hoặc chuyển vị trí.” Nếu hết khối hoạt động ở kho thì khóa xác nhận lắp/thay, vẫn cho tháo đối với ô có khối. |
| Sức chứa / lịch / trạng thái khóa | Lỗi tại sức chứa nếu vị trí cuối còn khối; tại thời gian kết thúc nếu ≤ bắt đầu; tại danh sách đài nếu trống. Trạng thái mặc định vẫn hiện phân loại bị khóa và lý do, bỏ hành động xóa. |
| Lỗi hệ thống | Alert cố định: “Chưa thể lưu thay đổi. Vui lòng tải lại dữ liệu và thử lại.” Với truy cập tới bản ghi đã mất, hiện “Không tìm thấy bản ghi” và nút quay về danh sách. |

Sử dụng các phần tử có ngữ nghĩa (tiêu đề, `table`, `th`, label). Tab đi theo thứ tự đọc. Dialog giới hạn focus, Escape đóng khi phù hợp, trả focus về nút mở khi đóng. AlertDialog ưu tiên nút Hủy. Dùng focus ring dễ thấy và vùng bấm có tên tiếng Việt. WCAG AA mục tiêu 4,5:1 chữ thường và 3:1 cho chữ lớn, viền điều khiển và chỉ báo focus. Giữ nhãn trạng thái khi màu tùy chỉnh thay đổi. Thông báo lỗi gần trường; khi lỗi toàn form đặt Alert trước các trường.

## 7. Quyết định, nghiệm thu và giới hạn

| ID | Trạng thái bàn giao |
| --- | --- |
| D1 | Chờ quyết định về nhật ký thay thế và thống kê thay gần đây. Mốc hiện tại hỗ trợ thay thế đầy đủ và bỏ các giao diện/đếm này. Phương án bảng nhật ký nhẹ vẫn mở. |
| D2 | Chờ phê duyệt lưu trữ đài có lịch sử hoặc phương án từ chối xóa. Hiện chặn đài có bất kỳ liên kết bảo trì nào; không có hành động Lưu trữ. Xóa đài không có liên kết cần trả khối về kho. |
| D3 | Chờ phê duyệt riêng quy tắc chặn xóa/lưu trữ khi có `SCHEDULED` hoặc `IN_PROGRESS`. Chặn toàn bộ liên kết theo hành vi hiện có trong thời gian chờ. |
| D5 | Đã duyệt hướng giao diện với sidebar xanh đậm, màu theo ngữ nghĩa và bố cục ở Figma. Giữ màu cấu hình cùng mô tả/kết quả bảo trì tùy chọn. Kiểm tra hiển thị và tương tác trên bản dựng khi triển khai. |

- Ngày 1: kiểm tra hợp đồng hiện tại, cấu hình shadcn/Tailwind, shell và tài nguyên cục bộ. Ngày 2: kho, trạng thái, đài/tủ và các form. Ngày 3: giao dịch khe tủ, sức chứa, luồng lỗi và hoàn nguyên. Ngày 4: tổng quan và bảo trì FullCalendar. Ngày 5: tích hợp, kiểm tra mất mạng/khởi động lại, lỗi cũ/CSRF, và tập demo.
- Giữ React/Vite + React Router, đích TypeScript, shadcn/ui/Tailwind/Lucide. Dùng React Hook Form/Zod và TanStack Query khi giúp triển khai; có thể giữ loader/action đang chạy trong mốc 5 ngày. Django và SQLite là lớp giao dịch và lưu trữ. Dùng một nguồn gốc cục bộ; đóng gói JS, CSS, icon, locale và phông cục bộ. Kiểm tra bản dựng từ `apps/web/dist/`, dùng localhost và thử khi ngắt Internet.
- Nghiệm thu P0: CRUD đúng quyền vị trí; tên trùng; danh sách đủ vị trí; di chuyển tủ cùng khối hỏng; giảm sức chứa an toàn; tạo trực tiếp khối hỏng; từ chối lắp/thay/chuyển sai trạng thái hoặc sai nguồn/đích; tháo mọi trạng thái; thay hoạt động bằng hoạt động; hoàn nguyên toàn bộ khi giao dịch thất bại; trạng thái mặc định an toàn; bảo trì đa đài, nhiều ngày, hồi cứu DONE, giữ CANCELLED; tổng và sức chứa khớp. Kiểm thêm fetch lỗi, tải lại URL sâu, dấu tiếng Việt, bàn phím, viewport, lưu qua lần khởi động lại và không có yêu cầu mạng ngoài.
- P1: danh sách bảo trì, bấm ô ngày để tạo, đánh dấu quá hạn, xử lý trùng lịch theo đài, liên kết bộ đếm, sắp xếp tủ, làm mới tổng quan và cải thiện cách báo kho thiếu. Phạm vi MVP loại trừ đăng nhập, làm việc theo lô, hoàn tác, tự kiểm tương thích, nhiều kho, tài liệu đính kèm, theo dõi phần cứng và liên kết bảo trì với thay khối.
- Prototype minh họa các bản ghi hư cấu và chuyển khung theo nút. Trường biểu mẫu trong trình diễn có dữ liệu điền sẵn; bộ lọc, tính toán, phân quyền thao tác theo dữ liệu, kiểm tra hợp lệ và lưu trữ thực thuộc bản triển khai. Các màn hình kiểm lỗi dùng tình huống mẫu; kết quả thực thi backend/offline cần được kiểm trên ứng dụng.

**Đối chiếu luồng.** Đã chạy mẫu chuyển Khối RF-02 từ 01 sang 03 và kiểm tổng hiển thị giữ nguyên. Đã tạo lịch nhiều ngày cho hai đài, mở chi tiết và lưu kết quả trong trình phát Figma. Dùng luồng Figma gốc để đối chiếu chuỗi thao tác đầy đủ và dữ liệu mẫu của FLW-01 đến FLW-03. Kiểm tra giao dịch, bàn phím, breakpoint và chạy offline trên bản dựng ứng dụng.

Tài liệu thành phần: [shadcn/ui](https://ui.shadcn.com/docs/components), [FullCalendar React](https://fullcalendar.io/docs/react).

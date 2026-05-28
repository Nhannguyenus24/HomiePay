# TÀI LIỆU TẢ CHI TIẾT HỆ THỐNG (PRODUCT REQUIREMENTS DOCUMENT - PRD)
## Tên dự án: ShareCost - Ứng Dụng Quản Lý & Tối Ưu Hóa Chi Tiêu Nhóm Toàn Diện
**Trạng thái:** Draft  
**Tác giả:** Hệ thống quản lý giải pháp tự động  
**Phiên bản:** v1.0  
**Ngôn ngữ:** Tiếng Việt  

---

## 1. TỔNG QUAN DỰ ÁN (PROJECT OVERVIEW)

### 1.1. Bối cảnh & Mục tiêu
Trong các hoạt động tập thể, gia đình, nhóm bạn thân hoặc đồng nghiệp, việc cùng nhau chi tiêu cho các hoạt động chung (ăn uống, du lịch, mua sắm, vận hành nhà chung) diễn ra rất phổ biến. Tuy nhiên, việc tính toán thủ công, ghi chép qua ứng dụng chat thường dẫn đến các vấn đề:
* Nhầm lẫn, sai sót số liệu khi số lượng giao dịch tăng lên.
* Nợ chồng chéo phức tạp (A nợ B, B nợ C, C nợ A) dẫn đến việc phải chuyển khoản qua lại nhiều lần, tốn phí và thời gian.
* Ngại nhắc nợ trực tiếp vì lý do tế nhị.
* Khó theo dõi lịch sử chi tiêu cá nhân trong tổng thể nhóm.

**ShareCost** ra đời nhằm giải quyết triệt để các bài toán trên thông qua một nền tảng trực quan, tự động hóa toàn bộ quy trình từ nhập liệu, tối ưu hóa dòng tiền (giảm tối đa số lượng giao dịch cần chuyển), đến việc tự động nhắc nợ một cách tinh tế qua các kênh giao tiếp phổ biến (Gmail, Zalo).

### 1.2. Đối tượng người dùng mục tiêu
* Nhóm bạn thân, đồng nghiệp thường xuyên ăn trưa, đi chơi cùng nhau.
* Bạn cùng phòng (Roommates) chia sẻ chi phí tiền nhà, điện nước, nhu yếu phẩm.
* Gia đình hoặc nhóm đi du lịch ngắn ngày/dài ngày cần quyết toán chi phí sau chuyến đi.

---

## 2. LUỒNG KIẾN TRÚC & TÍNH TOÁN CỐT LÕI (CORE ENGINE)

### 2.1. Thuật toán tối ưu hóa nợ chồng chéo (Debt Simplification Algorithm)
Khi một nhóm có nhiều thành viên cùng chi tiêu cho các mục đích khác nhau, số lượng cặp quan hệ nợ sẽ tăng theo cấp số nhân ($O(N^2)$). Hệ thống ShareCost tích hợp bộ xử lý tính toán dựa trên **Thuật toán Luồng Cực Đại (Max-Flow Min-Cut)** hoặc **Phương pháp Khớp số dư tài khoản (Net Balance Matching)** để đưa số lượng giao dịch cuối cùng về mức tối thiểu ($O(N)$).

#### Nguyên lý hoạt động:
1.  **Tính toán Số dư ròng (Net Balance):** Với mỗi thành viên $i$, hệ thống tính tổng số tiền họ đã trả thực tế ($Paid_i$) trừ đi tổng số tiền họ có trách nhiệm phải trả ($Spent_i$).
    $$	ext{Net Balance}_i = Paid_i - Spent_i$$
    * Nếu $	ext{Net Balance}_i > 0$: Thành viên này là **Chủ nợ** (Cần nhận lại tiền).
    * Nếu $	ext{Net Balance}_i < 0$: Thành viên này là **Con nợ** (Cần trả thêm tiền).
    * Nếu $	ext{Net Balance}_i = 0$: Thành viên này đã hòa vốn, không cần tham gia giao dịch cuối cùng.

2.  **Khử trùng lặp & Rút gọn:**
    * Hệ thống gom toàn bộ những người có $	ext{Net Balance} < 0$ vào nhóm $S$ (Người trả) và những người có $	ext{Net Balance} > 0$ vào nhóm $T$ (Người nhận).
    * Sắp xếp cả hai nhóm theo thứ tự giá trị tuyệt đối giảm dần.
    * Tiến hành khấu trừ liên tục: Lấy người nợ nhiều nhất trả cho người thu nhiều nhất. Cập nhật lại số dư ròng cho đến khi tất cả số dư bằng 0.

#### Ví dụ minh họa:
* **Trạng thái thô chưa tối ưu:**
    * A nợ B 100.000 VND
    * B nợ C 100.000 VND
    * C nợ A 50.000 VND
* **Kết quả sau khi chạy thuật toán ShareCost:**
    * Hệ thống tính Net Balance: A (-50k), B (0k), C (+50k).
    * **Kết luận rút gọn:** Chỉ cần **A chuyển cho C 50.000 VND**. Hoàn toàn triệt tiêu vai trò trung gian của B và giảm từ 3 giao dịch xuống còn 1 giao dịch duy nhất.

---

## 3. MÔ TẢ CHI TIẾT TÍNH NĂNG (PRODUCT FEATURES DETAIL)

### FEATURE 01: QUẢN LÝ THÀNH VIÊN TRONG NHÓM
* **Mô tả:** Cho phép tạo, chỉnh sửa, xóa và quản lý danh sách các thành viên tham gia vào không gian chi tiêu chung.
* **Các trường dữ liệu bắt buộc cho một thành viên:**
    * `Tên đầy đủ (Full Name)`: Hiển thị trên các giấy tờ, thông báo chính thức.
    * `Biệt danh (Nickname)`: Hiển thị ngắn gọn trên giao diện app, bảng xếp hạng (UI/UX thân thiện).
    * `Số điện thoại (Phone Number)`: Dùng để định danh, liên kết tài khoản hoặc cấu hình gửi Zalo.
    * `Email`: Dùng để nhận báo cáo chi tiêu hàng tuần/tháng và nhận giấy nhắc nợ tự động.
* **Ràng buộc logic:** Trong một nhóm, `Số điện thoại` và `Email` của mỗi người phải là duy nhất. Cho phép tạo "Thành viên ảo" (chỉ có tên/biệt danh do chủ nhóm quản lý hộ, không bắt buộc nhập email/SĐT ngay từ đầu nếu người đó không dùng app).

### FEATURE 02: NHẬP CHI TIÊU LINH HOẠT (EXPENSE INGESTION)
* **Mô tả:** Hệ thống cung cấp form nhập liệu thông minh hỗ trợ 2 chế độ chia tiền.
* **Dữ liệu đầu vào tổng quát:**
    * `Danh mục (Category)`: Dropdown chọn (Ăn uống, Di chuyển, Nhà ở, Mua sắm, Giải trí, Khác).
    * `Tổng số tiền (Total Amount)`: Đơn vị VND, có định dạng dấu phẩy phân cách hàng nghìn.
    * `Lý do tổng (Description)`: Chuỗi văn bản mô tả nội dung chi tiêu (Ví dụ: "Đi ăn lẩu Haidilao mừng sinh nhật Bình").
    * `Người thanh toán (Paid By)`: Chọn 1 hoặc nhiều người đã ứng tiền trước.
* **Chế độ chia tiền (Split Options):**
    * **Chế độ 1: Chia đều (Default Split):** Hệ thống hiển thị danh sách checkbox các thành viên. Người dùng chỉ cần tick chọn những thành viên tham gia vào khoản chi đó. Hệ thống tự động lấy `Tổng số tiền / Số người được chọn` để tính ra số tiền mỗi người gánh chịu.
    * **Chế độ 2: Chia chi tiết (Custom Split):** Áp dụng khi mỗi người tiêu hao một lượng ngân sách khác nhau (Ví dụ: Đi ăn nhưng A gọi món riêng, B không uống bia). Giao diện hiển thị ô nhập tiền kế bên tên từng thành viên được chọn.
        * *Yêu cầu bắt buộc:* Mỗi dòng nhập số tiền chi tiết cho từng người **phải kèm theo một ô nhập lý do riêng** (Ví dụ: "A - 150.000 VND - Gọi thêm thịt bò", "B - 80.000 VND - Chỉ uống nước ngọt").
        * *Ràng buộc hệ thống:* Tổng số tiền nhập lẻ của các thành viên phải khớp chính xác 100% với `Tổng số tiền` đã khai báo ở phía trên. Nếu lệch, hệ thống sẽ báo lỗi và khóa nút "Lưu".

### FEATURE 03: LỊCH SỬ CHI TIÊU CÁ NHÂN VÀ NHÓM
* **Mô tả:** Nơi lưu trữ toàn bộ tiến trình dòng tiền của nhóm, hỗ trợ lọc và truy xuất thông tin nhanh chóng.
* **Tính năng con:**
    * Bộ lọc (Filter) theo Thành viên, theo Khoản thời gian (Từ ngày - Đến ngày) và theo Danh mục (Category).
    * Khả năng nhấn vào từng dòng lịch sử để xem chi tiết (Ai đã trả tiền, chế độ chia tiền là gì, lý do chi tiết của từng người nếu chọn Custom Split).
    * Tính năng xuất file báo cáo (Excel/PDF) gửi vào nhóm chat.

### FEATURE 04: XEM SỐ TIỀN CẦN TRẢ & QUYẾT TOÁN TỐI ƯU
* **Mô tả:** Màn hình hiển thị trạng thái tài chính hiện tại của cá nhân đối với toàn nhóm.
* **Yêu cầu hiển thị:**
    * Con số tổng hợp lớn: **"Bạn cần trả tổng cộng: X.XXX VND"** hoặc **"Bạn sẽ nhận lại tổng cộng: Y.YYY VND"**.
    * Bảng danh sách chi tiết các khoản chi tạo nên con số đó (List rõ khoản chi nào, ngày nào, ai ứng, mình tham gia bao nhiêu).
    * **Nút "Quyết toán thông minh":** Khi nhấn vào, hệ thống chạy thuật toán khử nợ chồng chéo (đã nêu ở mục 2.1) và hiển thị danh sách hướng dẫn chuyển khoản tối ưu nhất (Ví dụ: Bạn chỉ cần chuyển khoản cho @Khanh số tiền 120.000 VND là xóa sạch nợ với cả nhóm).

### FEATURE 05: NHẮC NỢ TỰ ĐỘNG THEO CẤU HÌNH (CRON JOB REMINDER)
* **Mô tả:** Cho phép thiết lập hệ thống tự động quét dữ liệu nợ và phát tín hiệu cảnh báo đến các thành viên chưa hoàn thành nghĩa vụ tài chính.
* **Chế độ cấu hình (Cấu hình linh hoạt):**
    * `Theo thời gian cố định (Fixed Schedule)`: Chọn gửi vào một ngày cố định trong tháng (ví dụ: ngày 30 hàng tháng lúc 09:00 AM) hoặc ngày cố định trong tuần (ví dụ: Thứ Hai lúc 08:00 AM).
    * `Theo sự kiện tùy biến (Custom Config)`: Nhắc nợ sau khi khoản chi lớn được tạo ra $X$ tiếng, hoặc khi số dư nợ âm của một cá nhân vượt quá một ngưỡng quy định (Ví dụ: Hễ cứ nợ vượt quá 500.000 VND là hệ thống tự động kích hoạt nhắc nợ).

### FEATURE 06: DỊCH VỤ GỬI GIẤY NỢ "TINH TẾ" (GMAIL & ZALO INTEGRATION)
* **Mô tả:** Khi chủ nhóm hoặc hệ thống kích hoạt nhắc nợ, app không nhắn tin thô lỗ mà sinh ra một "Giấy Đòi Nợ Thân Thiện" và gửi qua hai kênh:
    1.  **Gmail API:** Gửi một email định dạng HTML chuyên nghiệp, có logo ShareCost, bảng liệt kê các khoản nợ kèm mã QR Code chuyển khoản ngân hàng (VietQR tích hợp sẵn số tiền và nội dung chuyển khoản).
    2.  **Zalo Webhook/Zalo OA:** Gửi tin nhắn dạng Card (Zalo Notification Service - ZNS) trực tiếp đến số điện thoại thành viên với nội dung ngắn gọn, đính kèm link xem chi tiết trên app.
* **Mẫu nội dung tinh tế:** *"Ting ting! Cà phê hay trà đào, tiền nào cũng quý. Biệt đội ShareCost nhắc nhẹ biệt danh [@Nickname] có một vài khoản chi chung chưa quyết toán với tổng số tiền là [X.XXX VND]. Hãy nhấn vào link dưới đây để quét QR chuyển khoản trong 3 giây nhé! Chúc bạn một ngày vui vẻ!"*

### FEATURE 07: BẢNG XẾP HẠNG VUI VẺ (FRIENDLY RANKING)
* **Mô tả:** Giảm bớt sự căng thẳng của vấn đề tiền bạc bằng cách biến nó thành trò chơi hóa (Gamification). Bảng xếp hạng cập nhật theo tháng dựa trên hành vi chi tiêu và thanh toán.
* **Các danh hiệu (Badges) vui nhộn:**
    * 🥇 **"Đại Thần Đại Gia"**: Người hay ứng tiền chi trả cho nhóm nhiều nhất, cứu cánh của cả đội.
    * 🥈 **"Chiến Thần Tốc Độ"**: Người luôn chuyển khoản quyết toán nhanh nhất nhóm ngay sau khi có thông báo (trong vòng 5-10 phút).
    * 🥉 **"Chúa Tể Dùng Dằng"**: Người thường xuyên lọt top thanh toán chậm nhất hoặc để hệ thống phải gửi giấy nhắc nợ nhiều lần nhất (mang tính chất trêu đùa, thân thiện).
    * 🏅 **"Thần Giữ Của"**: Người có tổng chi tiêu cá nhân thấp nhất trong tháng (tiết kiệm nhất nhóm).


### FEATURE 08: QUYẾT TOÁN HAI CHIỀU - ĐỒNG THUẬN SONG PHƯƠNG (TWO-WAY APPROVAL SETTLEMENT)

* **Mô tả:** Thay vì hệ thống tự động gạch nợ khi một người bấm nút, tính năng này yêu cầu quy trình bắt tay giao dịch (Handshake Protocol) giữa Người trả (Debtor) và Người nhận (Creditor). Giao dịch quyết toán chỉ được coi là hoàn tất khi cả hai bên đều bấm phê duyệt (Approve).

* **Luồng xử lý logic (Workflow):**

    1. **Khởi tạo:** Người trả thực hiện chuyển khoản (quét VietQR) và bấm nút "Tôi đã chuyển tiền" trên hệ thống, có thể đính kèm ảnh chụp màn hình (Bill) chuyển khoản. Trạng thái giao dịch đổi thành **Chờ Người Nhận Xác Nhận (Pending Creditor)**.

    2. **Thông báo:** Hệ thống lập tức bắn thông báo In-app và Zalo đến Người nhận: `@Biệt_danh_người_trả` vừa đánh dấu đã trả cho bạn X.XXX VND. Vui lòng kiểm tra tài khoản ngân hàng và xác nhận.

    3. **Phê duyệt kép (Double Approval):**

        - Người nhận mở app, kiểm tra biến động số dư và bấm nút "Tôi đã nhận đủ tiền".

        - Trạng thái giao dịch chuyển sang **Đã quyết toán hoàn toàn (Settled)**. Hệ thống tự động khấu trừ số dư nợ chồng chéo của cả 2 trong nhóm và cập nhật điểm Uy tín tài chính cho Bảng xếp hạng.

    4. **Xử lý tranh chấp (Dispute):** Nếu sau 48 tiếng người nhận không bấm Approve hoặc bấm "Chưa nhận được", hệ thống sẽ treo giao dịch ở trạng thái **Tranh chấp (Disputed)** và giữ nguyên số nợ cũ để chủ nhóm vào can thiệp.
---

## 4. THIẾT KẾ VÀ MÔ TẢ GIAO DIỆN NGƯỜI DÙNG (UI/UX DESIGN SPECIFICATION)

Giao diện của ShareCost được thiết kế theo ngôn ngữ **Modern Neo-Brutalism kết hợp Clean Minimalist**: Sử dụng các mảng bo góc lớn ($16px-24px$), đổ bóng đổ khối sắc nét (drop shadow cứng không blur để tạo sự hiện đại), font chữ Sans-serif hiện đại (Inter / Roboto), và các gam màu tương phản dịu mắt (Muted Pastel) tạo cảm giác công nghệ cao, trẻ trung nhưng không bị lòe loẹt.

Dưới đây là sơ đồ giao diện chi tiết cho các màn hình cốt lõi dưới dạng sơ đồ ký tự trực quan (ASCII Mockup).

### 4.1. MÀN HÌNH CHỦ (DASHBOARD) - TRẠNG THÁI TỔNG QUAN

```
+-------------------------------------------------------------------------+
| [=] SHARECOST APP                      (Avatar) [Nhân Nguyễn] |
+-------------------------------------------------------------------------+
|  TỔNG QUAN TÀI CHÍNH NHÓM: "Biệt Đội Ăn Trưa"                           |
|  +-------------------------------------------------------------------+  |
|  |  Số dư hiện tại của bạn:                                          |  |
|  |  - 320.000 VND  (Bạn đang nợ nhóm)                                |  |
|  |                                                                   |  |
|  |  [ NÚT: QUYẾT TOÁN NHANH ]        [ NÚT: TỐI ƯU HÓA DÒNG TIỀN ]   |  |
|  +-------------------------------------------------------------------+  |
|                                                                         |
|  LỐI VÀO NHANH (QUICK ACTIONS)                                          |
|  +--------------------+  +--------------------+  +--------------------+ |
|  | [ + Thêm Chi Tiêu ]|  | [ 👥 Thành Viên ]   |  | [ 🏆 Xếp Hạng ]     | |
|  +--------------------+  +--------------------+  +--------------------+ |
|                                                                         |
|  CÁC KHOẢN CHI GẦN ĐÂY                                                  |
|  +-------------------------------------------------------------------+  |
|  | 🍔 Ăn trưa Haidilao      |  Người trả: @Binh   |  Tổng: 1.200.000đ |  |
|  | 📅 28/05/2026            |  Bạn gánh: 300.000đ |  [ Xem chi tiết ] |  |
|  +-------------------------------------------------------------------+  |
|  | ☕ Cà phê Highland       |  Người trả: @Vu     |  Tổng:   180.000đ |  |
|  | 📅 27/05/2026            |  Bạn gánh:  45.000đ |  [ Xem chi tiết ] |  |
|  +-------------------------------------------------------------------+  |
|                                                                         |
|  [🏠 Home]          [📊 Lịch Sử]          [🔔 Nhắc Nợ]          [⚙️ Cài Đặt] |
+-------------------------------------------------------------------------+
```

* **Mô tả UI Màn hình chủ:** * Phần Header chứa logo ứng dụng thiết kế tối giản góc cạnh và avatar người dùng.
    * Card Tổng quan sử dụng background màu xanh Mint pastel dịu mát nếu số dư dương, hoặc màu cam nhạt pastel nếu số dư âm (đang nợ tiền) để cảnh báo thị giác tinh tế.
    * Các nút bấm Action lớn, đổ bóng $4px$ đen cứng cáp, bo góc tròn $12px$.

### 4.2. MÀN HÌNH NHẬP CHI TIÊU THÔNG MINH (ADD EXPENSE)

```
+-------------------------------------------------------------------------+
| [<] THÊM KHOẢN CHI TIÊU MỚI                                             |
+-------------------------------------------------------------------------+
|  1. THÔNG TIN CHUNG                                                     |
|  Danh mục:  [ 🍔 Ăn uống          [v] ]                                 |
|  Số tiền:   [ 1.500.000                 ] VND                           |
|  Lý do tổng:[ Tiền buffet tối cuối tuần  ]                              |
|  Người trả: [ @Nhan (Bạn)         [v] ]                                 |
|                                                                         |
|  2. CHẾ ĐỘ CHIA TIỀN (SPLIT METHOD)                                     |
|  ( ) Chia đều cho cả nhóm         (*) Chia chi tiết từng người          |
|                                                                         |
|  [ Danh sách thành viên tham gia ]                                      |
|  [x] @Nhan (Bạn)  Số tiền: [ 500.000   ] Lý do: [ Ăn combo A          ] |
|  [x] @Vu          Số tiền: [ 400.000   ] Lý do: [ Ăn combo B          ] |
|  [x] @Khanh       Số tiền: [ 600.000   ] Lý do: [ Ăn combo C + Nước   ] |
|  [ ] @Binh        Số tiền: [ 0         ] Lý do: [ Không tham gia      ] |
|  ---------------------------------------------------------------------  |
|  TRẠNG THÁI KIỂM TRA ĐỐI CHIẾU:                                         |
|  Tổng nhập lẻ (1.500.000) = Tổng khai báo (1.500.000)  ===> [ HOÀN HẢO] |
|                                                                         |
|  [ NÚT LỚN: TẠO GIAO DỊCH & CẬP NHẬT SỐ DƯ ]                            |
+-------------------------------------------------------------------------+
```

* **Mô tả UI Màn hình Nhập chi tiêu:**
    * Khi chọn radio button "Chia chi tiết từng người", một danh sách động (Dynamic List) sẽ trượt xuống mượt mà bằng hiệu ứng animation.
    * Mỗi thành viên sẽ có hai ô input kế bên: Một ô nhập số lượng tiền dạng số, một ô text nhập lý do cụ thể.
    * Hệ thống liên tục chạy đối soát realtime. Nếu tổng tiền lẻ cộng lại khác tổng tiền gốc, thông báo màu đỏ sẽ hiện lên và nút Lưu sẽ bị mờ đi (disabled). Khi hai con số bằng nhau, thông báo đổi sang nhãn xanh "[HOÀN HẢO]" và nút lưu sáng lên rực rỡ với hiệu ứng đổ bóng.

### 4.3. MÀN HÌNH THIẾT LẬP NHẮC NỢ (REMINDER CONFIGURATION)

```
+-------------------------------------------------------------------------+
| [<] CẤU HÌNH NHẮC NỢ TỰ ĐỘNG                                            |
+-------------------------------------------------------------------------+
|  KÍCH HOẠT NHẮC NỢ TỰ ĐỘNG: [ SWITCH: ON ]                              |
|                                                                         |
|  CHẾ ĐỘ TỰ ĐỘNG KHỞI CHẠY (TRIGGER):                                    |
|  [x] Theo lịch cố định (Fixed Cron Job)                                 |
|      Tần suất: [ Hàng tuần      [v] ]                                   |
|      Vào ngày: [ Thứ Hai        [v] ] Lúc: [ 09:00 AM ]                 |
|                                                                         |
|  [x] Theo hạn mức chạm ngưỡng (Threshold Trigger)                       |
|      Khi thành viên nợ vượt quá: [ 500.000     ] VND                    |
|                                                                         |
|  KÊNH PHÁT HÀNH THÔNG BÁO TINH TẾ:                                      |
|  [x] Gửi Email (Hệ thống tự động soạn thư kèm VietQR quyết toán)       |
|  [x] Gửi Tin nhắn Zalo (Gửi qua số điện thoại định danh thành viên)       |
|                                                                         |
|  XEM TRƯỚC MẪU NỘI DUNG (PREVIEW INTERFACE):                            |
|  +-------------------------------------------------------------------+  |
|  | Tiêu đề: [ShareCost] Nhắc nhẹ lịch quyết toán chi phí chung       |  |
|  | Nội dung: Chào @Nickname, hệ thống kiểm tra thấy bạn đang có một   |  |
|  | số khoản nợ chưa thanh toán tổng giá trị là [X.XXXđ]...           |  |
|  +-------------------------------------------------------------------+  |
|                                                                         |
|  [ NÚT: LƯU CẤU HÌNH HỆ THỐNG ]   [ NÚT: KÍCH HOẠT ĐÒI NỢ KHẨN CẤP ĐƠN ]|
+-------------------------------------------------------------------------+
```

### 4.4. MÀN HÌNH BẢNG XẾP HẠNG VUI VẺ (FRIENDLY GAMIFICATION RANKING)

```
+-------------------------------------------------------------------------+
| [<] BẢNG VÀNG DANH HIỆU THÁNG 05/2026                                   |
+-------------------------------------------------------------------------+
|  THỜI GIAN CÒN LẠI ĐỂ ĐỔI NGÔI: 3 NGÀY 04 TIẾNG                         |
|                                                                         |
|  🥇 ĐẠI THẦN ĐẠI GIA (Ứng tiền nhiều nhất)                              |
|  🏆 @Nhan Nguyen - Tổng ứng: 4.500.000 VND [Huy hiệu Vàng 🌟]           |
|                                                                         |
|  ⚡ CHIẾN THẦN TỐC ĐỘ (Trả nợ nhanh nhất nhóm)                           |
|  ⚡ @Khanh Phan - Thời gian trung bình: 4.5 phút [Huy hiệu Sấm Sét ⚡]   |
|                                                                         |
|  🐢 CHÚA TỂ DÙNG DẰNG (Nhắc nợ nhiều nhất tháng)                         |
|  🐢 @Vu Nguyen - Số lần bị gửi giấy đòi nợ: 5 lần [Icon Con Rùa 🐢]     |
|                                                                         |
|  ---------------------------------------------------------------------  |
|  [ BẢNG CHI TIẾT ĐIỂM UY TÍN TÀI CHÍNH CỦA CÁC THÀNH VIÊN ]             |
|  1. @Khanh Phan   -------------------> 98/100 Điểm Uy Tín (Hạng S)       |
|  2. @Nhan Nguyen  -------------------> 95/100 Điểm Uy Tín (Hạng A)       |
|  3. @Binh Le      -------------------> 80/100 Điểm Uy Tín (Hạng B)       |
|  4. @Vu Nguyen    -------------------> 45/100 Điểm Uy Tín (Hạng F)       |
|                                                                         |
|  * Ghi chú: Điểm uy tín dùng để tính toán thứ hạng và mở khóa các       |
|    gói sticker, theme giao diện độc quyền cho tài khoản cá nhân.         |
+-------------------------------------------------------------------------+
```

* **Mô tả UI Màn hình Bảng xếp hạng:**
    * Sử dụng các emoji khổ lớn đầy màu sắc để tạo tính vui vẻ, giải tỏa bớt áp lực đòi tiền.
    * Thanh tiến trình (Progress Bar) biểu thị điểm uy tín tài chính trực quan, bo tròn đầy đặn.

---

## 5. CÁC YÊU CẦU PHI CHỨC NĂNG VÀ AN TOÀN (NON-FUNCTIONAL REQUIREMENTS)

1.  **Tốc độ xử lý tính toán:** Thuật toán tối ưu hóa nợ phải thực hiện dưới $100ms$ với nhóm tối đa 100 thành viên và 10,000 giao dịch chồng chéo.
2.  **Độ chính xác dữ liệu:** Hệ thống sử dụng kiểu dữ liệu số nguyên (BigInt) hoặc Decimal chính xác cao để xử lý tiền tệ, tuyệt đối không dùng kiểu Float để tránh lỗi làm tròn dấu phẩy động trong lập trình.
3.  **Bảo mật thông tin:** Số điện thoại, Email của thành viên phải được lưu trữ mã hóa cơ bản để tránh rò rỉ dữ liệu làm phiền người dùng. Các API giao tiếp với Zalo và Gmail phải thông qua kênh HTTPS bảo mật mã hóa đầu cuối.

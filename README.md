# Excel Data Processor

Ứng dụng xử lý dữ liệu Excel cho phép insert dữ liệu từ một file Excel sang file Excel khác với khả năng chọn sheet và cột cụ thể.

## 🏗️ Kiến trúc hệ thống

```
project_excel_v2/
├── backend/         # Go API Server
│   ├── main.go      # Server chính
│   ├── go.mod       # Go modules
│   ├── uploads/     # Thư mục lưu file upload
│   └── README.md    # Hướng dẫn backend
├── frontend/        # React.js UI
│   ├── src/         # Source code React
│   ├── public/      # Static files
│   ├── package.json # npm dependencies
│   └── README.md    # Hướng dẫn frontend
└── README.md        # File này
```

## 🚀 Tính năng chính

### 1. Upload và quản lý file Excel

- ✅ Upload file Excel (.xlsx, .xls)
- ✅ Xem danh sách file đã upload
- ✅ Xóa file không cần thiết
- ✅ Drag & drop hỗ trợ

### 2. Phân tích cấu trúc Excel

- ✅ Lấy danh sách các sheet trong file
- ✅ Lấy tên các cột (header) trong sheet
- ✅ Hiển thị thông tin cột kèm index (A, B, C...)

### 3. Xử lý dữ liệu

- ✅ Chọn file nguồn → sheet → cột
- ✅ Chọn file đích → sheet → cột
- ✅ Insert dữ liệu từ cột nguồn vào cột đích
- ✅ Tự động tìm vị trí insert (sau hàng cuối)
- ✅ Báo cáo kết quả (số dòng đã insert)

## 🛠️ Công nghệ sử dụng

### Backend (Go)

- **Gin Framework**: Web framework cho Go
- **Excelize**: Thư viện xử lý Excel file
- **CORS**: Hỗ trợ cross-origin requests

### Frontend (React)

- **React 18**: JavaScript library cho UI
- **Ant Design**: Component library
- **Axios**: HTTP client
- **React Dropzone**: File upload component

## 📦 Cài đặt và chạy

### 1. Cài đặt Backend (Go)

```bash
cd backend
go mod init excel-processor
go mod tidy
go run main.go
```

Server sẽ chạy tại: http://localhost:8080

### 2. Cài đặt Frontend (React)

```bash
cd frontend
npm install
npm start
```

Ứng dụng sẽ chạy tại: http://localhost:3000

## 🔧 API Endpoints

| Method | Endpoint                              | Mô tả                        |
| ------ | ------------------------------------- | ---------------------------- |
| POST   | `/upload`                             | Upload file Excel            |
| GET    | `/files`                              | Lấy danh sách file           |
| GET    | `/excel-info/:filename`               | Lấy thông tin sheet của file |
| GET    | `/sheet-columns/:filename/:sheetname` | Lấy cột của sheet            |
| POST   | `/insert-data`                        | Thực hiện insert dữ liệu     |
| DELETE | `/file/:filename`                     | Xóa file                     |

## 📝 Cách sử dụng

1. **Upload Files**:

   - Kéo thả hoặc click để upload file Excel
   - Hỗ trợ nhiều file cùng lúc

2. **Chọn Source (Nguồn)**:

   - Chọn file nguồn
   - Chọn sheet trong file
   - Chọn cột chứa dữ liệu cần copy

3. **Chọn Target (Đích)**:

   - Chọn file đích
   - Chọn sheet đích
   - Chọn cột đích để insert dữ liệu

4. **Thực hiện Transfer**:
   - Click "Start Data Transfer"
   - Xem kết quả và số dòng đã insert

## 🔒 Lưu ý bảo mật

- File upload được lưu trong thư mục `backend/uploads/`
- Chỉ chấp nhận file Excel (.xlsx, .xls)
- Không có xác thực user (development mode)

## 🐛 Troubleshooting

### Backend không khởi động được:

```bash
# Kiểm tra Go version
go version

# Install dependencies
go mod tidy
```

### Frontend không connect được Backend:

- Kiểm tra proxy setting trong `package.json`
- Đảm bảo backend đang chạy tại port 8080
- Kiểm tra CORS configuration

### File upload lỗi:

- Kiểm tra file format (.xlsx, .xls)
- Kiểm tra dung lượng file
- Kiểm tra quyền write trong thư mục uploads

## 📈 Phát triển tiếp theo

- [ ] Xác thực người dùng
- [ ] Preview dữ liệu trước khi insert
- [ ] Hỗ trợ nhiều định dạng file khác
- [ ] Lưu lịch sử xử lý
- [ ] Export log và báo cáo

## 👨‍💻 Hỗ trợ

Nếu có vấn đề, hãy kiểm tra:

1. Log của backend server
2. Console của browser (F12)
3. Network tab để xem API calls
4. File permissions trong thư mục uploads

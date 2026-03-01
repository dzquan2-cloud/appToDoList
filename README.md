# Todo App - Ứng dụng quản lý công việc

Ứng dụng Todo List với Node.js, Express, MongoDB và EJS.

## Yêu cầu hệ thống

- Node.js v14+
- MongoDB (chạy local hoặc MongoDB Atlas)

## Cài đặt

```bash
# Di chuyển vào thư mục project
cd bttet

# Cài đặt dependencies
npm install

# Tạo dữ liệu mẫu
node seed.js

# Chạy ứng dụng
npm start
# hoặc
npm run dev  # (chế độ development với nodemon)
```

## Cấu hình

File `.env`:
```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/todo_app
SESSION_SECRET=your_session_secret_key_here
```

## Thông tin đăng nhập

### Admin
- Username: `admin`
- Password: `admin123`

### User thường
- Username: `nguyenquan`
- Password: `123456`

---

## LEVEL 1: API Endpoints

### User APIs

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/api/users/register` | Đăng ký user mới (password được băm tự động) |
| POST | `/api/users/login` | Đăng nhập |
| POST | `/api/users/logout` | Đăng xuất |
| GET | `/api/users` | Lấy tất cả users |
| GET | `/api/users/nguyen` | Lấy users có họ 'Nguyễn' |

### Task APIs

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/tasks` | **getAllTasks** - Lấy tất cả tasks |
| GET | `/api/tasks/user/:username` | Lấy tasks theo username |
| GET | `/api/tasks/today` | Lấy tasks trong ngày hiện tại |
| GET | `/api/tasks/incomplete` | Lấy tasks chưa hoàn thành |
| GET | `/api/tasks/nguyen-users` | Lấy tasks của users họ 'Nguyễn' |
| POST | `/api/tasks` | Tạo task mới |
| PUT | `/api/tasks/:id` | Cập nhật task |
| PATCH | `/api/tasks/:id/complete` | Đánh dấu hoàn thành |
| DELETE | `/api/tasks/:id` | Xóa task |

### Ví dụ sử dụng API với cURL:

```bash
# Đăng ký user
curl -X POST http://localhost:3000/api/users/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"123456","fullName":"Nguyễn Test"}'

# Lấy tất cả tasks
curl http://localhost:3000/api/tasks

# Lấy tasks chưa hoàn thành
curl http://localhost:3000/api/tasks/incomplete
```

---

## LEVEL 2: Giao diện Web (EJS)

Truy cập: `http://localhost:3000`

### Chức năng:
1. **Đăng ký/Đăng nhập** - Form đơn giản với validation
2. **Danh sách công việc** - Hiển thị tất cả tasks của user
3. **Thêm công việc** - Ô nhập liệu + nút thêm
4. **Xóa công việc** - Nút xóa cho mỗi task
5. **Đánh dấu hoàn thành** - Nút hoàn thành
6. **Progress bar** - Thanh tiến độ Bootstrap cho task có nhiều người

---

## LEVEL 3: Phân quyền và Multi-user Task

### Roles:
- **admin**: Có thể phân công task cho user khác
- **normal**: Chỉ quản lý task của mình

### Task APIs (Level 3):

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/api/tasks/:id/assign` | Admin phân công task |
| PATCH | `/api/tasks/:id/complete-assignment` | User hoàn thành phần được giao |
| GET | `/api/tasks/my-assignments` | Lấy tasks được giao cho mình |

### Luồng hoạt động:
1. Admin tạo task
2. Admin phân công cho nhiều users
3. Mỗi user click "Hoàn thành" để đánh dấu phần của mình
4. Progress bar hiển thị số người đã hoàn thành
5. Khi TẤT CẢ người được giao đều hoàn thành → Task hoàn tất

---

## Cấu trúc thư mục

```
bttet/
├── app.js              # File chính
├── package.json
├── seed.js             # Script tạo dữ liệu mẫu
├── .env
├── config/
│   └── database.js     # Cấu hình MongoDB
├── models/
│   ├── User.js        # Model User
│   └── Task.js        # Model Task
├── routes/
│   ├── userRoutes.js  # API routes cho User
│   └── taskRoutes.js  # API routes cho Task
└── views/
    ├── login.ejs      # Trang đăng nhập
    ├── register.ejs   # Trang đăng ký
    └── tasks.ejs      # Trang quản lý task
```

---

## Screenshots

### Trang đăng nhập
![Login](screenshots/login.png)

### Danh sách công việc
![Tasks](screenshots/tasks.png)

### Progress bar
![Progress](screenshots/progress.png)

---

## Tác giả

Nguyễn Duy Quân - CNTT3

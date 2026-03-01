# 🎯 Hướng dẫn Demo - Todo App

## Khởi động nhanh
```bash
cd bttet
npm install
node seed.js    # Tạo dữ liệu mẫu
npm start       # Chạy server tại localhost:3000
```

---

## 📌 Demo LEVEL 1: API (dùng Postman/Browser)

### 1. Lấy tất cả tasks
```
GET http://localhost:3000/api/tasks
```

### 2. Lấy tasks chưa hoàn thành
```
GET http://localhost:3000/api/tasks/incomplete
```

### 3. Lấy tasks trong ngày
```
GET http://localhost:3000/api/tasks/today
```

### 4. Lấy tasks của user họ "Nguyễn"
```
GET http://localhost:3000/api/tasks/nguyen-users
```

### 5. Đăng ký user mới (password tự băm)
```
POST http://localhost:3000/api/users/register
Body: { "username": "demo", "password": "123456", "fullName": "Demo User" }
```

---

## 📌 Demo LEVEL 2: Giao diện Web

Truy cập: **http://localhost:3000**

| Bước | Thao tác | Kết quả |
|------|----------|---------|
| 1 | Mở `/login` | Hiển thị form đăng nhập |
| 2 | Đăng nhập: `nguyenquan` / `123456` | Chuyển đến trang tasks |
| 3 | Nhập task mới → Click "Thêm" | Task xuất hiện trong danh sách |
| 4 | Click "Hoàn thành" | Task đổi màu xanh |
| 5 | Click "Xóa" | Task bị xóa |

---

## 📌 Demo LEVEL 3: Phân công (Multi-user)

### Đăng nhập Admin:
- Username: `admin`
- Password: `admin123`

| Bước | Thao tác | Kết quả |
|------|----------|---------|
| 1 | Đăng nhập admin | Thấy dropdown "Phân công" |
| 2 | Chọn user → Click "Phân công" | User được thêm vào task |
| 3 | Đăng nhập user khác | Thấy task trong "Được giao" |
| 4 | User click "Hoàn thành" | Progress bar tăng % |
| 5 | Tất cả user hoàn thành | Task = 100% |

---

## 🗂️ Cấu trúc quan trọng

```
bttet/
├── app.js           ← Entry point + View routes
├── models/
│   ├── User.js     ← Password hashing (bcrypt)
│   └── Task.js     ← assignedTo[] cho multi-user
├── routes/
│   ├── userRoutes.js  ← API đăng ký/đăng nhập
│   └── taskRoutes.js  ← API CRUD + phân công
└── views/
    └── tasks.ejs    ← Giao diện Bootstrap
```

---

## 💡 Điểm nổi bật để nói

1. **Password an toàn**: Dùng `bcrypt` băm trước khi lưu
2. **Progress bar**: Hiển thị phần trăm hoàn thành theo số người
3. **Phân quyền**: Admin có thể phân công, user thường chỉ xem task của mình
4. **Session**: Sử dụng express-session để quản lý đăng nhập

---

## Tài khoản test

| Role | Username | Password |
|------|----------|----------|
| Admin | admin | admin123 |
| User | nguyenquan | 123456 |
| User | tranthi | 123456 |

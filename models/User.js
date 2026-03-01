/**
 * Model User - Lưu trữ thông tin người dùng
 * 
 * Tính năng chính:
 * 1. Tự động băm password khi lưu (bcrypt)
 * 2. Phân quyền admin/normal
 * 3. Method comparePassword để đăng nhập
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: [true, 'Username là bắt buộc'],
        unique: true,
        trim: true,
        minlength: [3, 'Username phải có ít nhất 3 ký tự']
    },
    password: {
        type: String,
        required: [true, 'Password là bắt buộc'],
        minlength: [6, 'Password phải có ít nhất 6 ký tự']
    },
    fullName: {
        type: String,
        required: [true, 'Họ tên là bắt buộc'],
        trim: true
    },
    role: {
        type: String,
        enum: ['admin', 'normal'],
        default: 'normal'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Middleware băm password trước khi lưu
userSchema.pre('save', async function(next) {
    // Chỉ băm password nếu nó được thay đổi
    if (!this.isModified('password')) {
        return next();
    }
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Method so sánh password
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Lấy họ từ fullName (ví dụ: "Nguyễn Văn A" -> "Nguyễn")
userSchema.methods.getLastName = function() {
    const nameParts = this.fullName.trim().split(' ');
    return nameParts[0];
};

module.exports = mongoose.model('User', userSchema);

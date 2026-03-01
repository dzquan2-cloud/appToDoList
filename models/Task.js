/**
 * Model Task - Lưu trữ công việc
 * 
 * Tính năng chính:
 * 1. Hỗ trợ phân công cho nhiều người (assignedTo)
 * 2. Theo dõi tiến độ từng người
 * 3. Priority: low/medium/high
 */
const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Tiêu đề task là bắt buộc'],
        trim: true
    },
    description: {
        type: String,
        trim: true,
        default: ''
    },
    // User tạo task
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Danh sách user được phân công (Level 3)
    assignedTo: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        isCompleted: {
            type: Boolean,
            default: false
        },
        completedAt: {
            type: Date,
            default: null
        }
    }],
    // Trạng thái hoàn thành của task
    isCompleted: {
        type: Boolean,
        default: false
    },
    // Thời gian hoàn thành
    completedAt: {
        type: Date,
        default: null
    },
    // Ngày đến hạn
    dueDate: {
        type: Date,
        default: null
    },
    // Ngày tạo
    createdAt: {
        type: Date,
        default: Date.now
    },
    // Mức độ ưu tiên
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    }
});

// Method kiểm tra task đã hoàn thành chưa (dựa vào tất cả người được assign)
taskSchema.methods.checkCompletion = function() {
    // Nếu không có ai được assign, chỉ cần creator hoàn thành
    if (this.assignedTo.length === 0) {
        return this.isCompleted;
    }
    
    // Nếu có người được assign, tất cả đều phải hoàn thành
    const allCompleted = this.assignedTo.every(assignment => assignment.isCompleted);
    return allCompleted;
};

// Middleware tự động cập nhật isCompleted và completedAt
taskSchema.pre('save', function(next) {
    if (this.assignedTo.length > 0) {
        const allCompleted = this.assignedTo.every(assignment => assignment.isCompleted);
        this.isCompleted = allCompleted;
        
        if (allCompleted && !this.completedAt) {
            this.completedAt = new Date();
        } else if (!allCompleted) {
            this.completedAt = null;
        }
    }
    next();
});

module.exports = mongoose.model('Task', taskSchema);

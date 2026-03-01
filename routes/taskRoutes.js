const express = require('express');
const router = express.Router();
const Task = require('../models/Task');
const User = require('../models/User');

// Middleware kiểm tra đăng nhập
const authMiddleware = (req, res, next) => {
    if (!req.session.userId) {
        return res.status(401).json({
            success: false,
            message: 'Vui lòng đăng nhập'
        });
    }
    next();
};

// ============ LEVEL 1 APIs ============

// Lấy tất cả các task (getAllTasks)
router.get('/', async (req, res) => {
    try {
        const tasks = await Task.find()
            .populate('createdBy', 'username fullName')
            .populate('assignedTo.user', 'username fullName')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: tasks.length,
            data: tasks
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Lấy task theo tên user (username)
router.get('/user/:username', async (req, res) => {
    try {
        const { username } = req.params;

        // Tìm user theo username
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy user'
            });
        }

        // Tìm tất cả task của user đó
        const tasks = await Task.find({ createdBy: user._id })
            .populate('createdBy', 'username fullName')
            .populate('assignedTo.user', 'username fullName')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: tasks.length,
            user: {
                username: user.username,
                fullName: user.fullName
            },
            data: tasks
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Xuất các task trong ngày hiện tại
router.get('/today', async (req, res) => {
    try {
        // Lấy ngày hiện tại (bắt đầu và kết thúc)
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        const tasks = await Task.find({
            createdAt: {
                $gte: startOfDay,
                $lte: endOfDay
            }
        })
            .populate('createdBy', 'username fullName')
            .populate('assignedTo.user', 'username fullName')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: tasks.length,
            date: startOfDay.toLocaleDateString('vi-VN'),
            data: tasks
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Xuất các task chưa hoàn thành
router.get('/incomplete', async (req, res) => {
    try {
        const tasks = await Task.find({ isCompleted: false })
            .populate('createdBy', 'username fullName')
            .populate('assignedTo.user', 'username fullName')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: tasks.length,
            data: tasks
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Xuất các task với những user có họ là 'Nguyễn'
router.get('/nguyen-users', async (req, res) => {
    try {
        // Tìm tất cả user có họ là Nguyễn
        const nguyenUsers = await User.find({
            fullName: { $regex: /^nguyễn/i }
        });

        const nguyenUserIds = nguyenUsers.map(user => user._id);

        // Tìm task của những user này
        const tasks = await Task.find({
            createdBy: { $in: nguyenUserIds }
        })
            .populate('createdBy', 'username fullName')
            .populate('assignedTo.user', 'username fullName')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: tasks.length,
            users: nguyenUsers.map(u => ({ username: u.username, fullName: u.fullName })),
            data: tasks
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Tạo task mới
router.post('/', authMiddleware, async (req, res) => {
    try {
        const { title, description, dueDate, priority } = req.body;

        const task = new Task({
            title,
            description,
            createdBy: req.session.userId,
            dueDate: dueDate ? new Date(dueDate) : null,
            priority: priority || 'medium'
        });

        await task.save();

        const populatedTask = await Task.findById(task._id)
            .populate('createdBy', 'username fullName');

        res.status(201).json({
            success: true,
            message: 'Tạo task thành công',
            data: populatedTask
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Cập nhật task
router.put('/:id', authMiddleware, async (req, res) => {
    try {
        const { title, description, dueDate, priority, isCompleted } = req.body;

        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy task'
            });
        }

        // Chỉ người tạo mới được sửa
        if (task.createdBy.toString() !== req.session.userId.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Bạn không có quyền sửa task này'
            });
        }

        if (title) task.title = title;
        if (description !== undefined) task.description = description;
        if (dueDate) task.dueDate = new Date(dueDate);
        if (priority) task.priority = priority;
        if (isCompleted !== undefined) {
            task.isCompleted = isCompleted;
            task.completedAt = isCompleted ? new Date() : null;
        }

        await task.save();

        const updatedTask = await Task.findById(task._id)
            .populate('createdBy', 'username fullName')
            .populate('assignedTo.user', 'username fullName');

        res.json({
            success: true,
            message: 'Cập nhật task thành công',
            data: updatedTask
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Đánh dấu task hoàn thành
router.patch('/:id/complete', authMiddleware, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy task'
            });
        }

        task.isCompleted = true;
        task.completedAt = new Date();
        await task.save();

        const updatedTask = await Task.findById(task._id)
            .populate('createdBy', 'username fullName');

        res.json({
            success: true,
            message: 'Đã đánh dấu task hoàn thành',
            data: updatedTask
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Xóa task
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy task'
            });
        }

        // Chỉ người tạo hoặc admin mới được xóa
        if (task.createdBy.toString() !== req.session.userId.toString() && req.session.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Bạn không có quyền xóa task này'
            });
        }

        await Task.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            message: 'Xóa task thành công'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// ============ LEVEL 3 APIs ============

// Phân công task cho user khác (chỉ admin)
router.post('/:id/assign', authMiddleware, async (req, res) => {
    try {
        // Kiểm tra quyền admin
        if (req.session.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Chỉ admin mới có quyền phân công task'
            });
        }

        const { userIds } = req.body; // Array of user IDs

        if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp danh sách user cần phân công'
            });
        }

        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy task'
            });
        }

        // Kiểm tra các user có tồn tại không
        const users = await User.find({ _id: { $in: userIds } });
        if (users.length !== userIds.length) {
            return res.status(400).json({
                success: false,
                message: 'Một hoặc nhiều user không tồn tại'
            });
        }

        // Thêm users vào assignedTo (không trùng)
        for (const userId of userIds) {
            const alreadyAssigned = task.assignedTo.some(
                a => a.user.toString() === userId.toString()
            );
            if (!alreadyAssigned) {
                task.assignedTo.push({
                    user: userId,
                    isCompleted: false,
                    completedAt: null
                });
            }
        }

        await task.save();

        const updatedTask = await Task.findById(task._id)
            .populate('createdBy', 'username fullName')
            .populate('assignedTo.user', 'username fullName');

        res.json({
            success: true,
            message: 'Phân công task thành công',
            data: updatedTask
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// User được phân công đánh dấu hoàn thành phần của mình
router.patch('/:id/complete-assignment', authMiddleware, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy task'
            });
        }

        // Tìm assignment của user hiện tại
        const assignment = task.assignedTo.find(
            a => a.user.toString() === req.session.userId.toString()
        );

        if (!assignment) {
            return res.status(403).json({
                success: false,
                message: 'Bạn không được phân công task này'
            });
        }

        // Đánh dấu hoàn thành
        assignment.isCompleted = true;
        assignment.completedAt = new Date();

        await task.save();

        const updatedTask = await Task.findById(task._id)
            .populate('createdBy', 'username fullName')
            .populate('assignedTo.user', 'username fullName');

        // Tính phần trăm hoàn thành
        const totalAssigned = updatedTask.assignedTo.length;
        const completedCount = updatedTask.assignedTo.filter(a => a.isCompleted).length;
        const progressPercent = totalAssigned > 0 ? Math.round((completedCount / totalAssigned) * 100) : 0;

        res.json({
            success: true,
            message: 'Đã đánh dấu hoàn thành phần việc của bạn',
            data: updatedTask,
            progress: {
                completed: completedCount,
                total: totalAssigned,
                percent: progressPercent,
                isFullyCompleted: updatedTask.isCompleted
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Lấy task được phân công cho user hiện tại
router.get('/my-assignments', authMiddleware, async (req, res) => {
    try {
        const tasks = await Task.find({
            'assignedTo.user': req.session.userId
        })
            .populate('createdBy', 'username fullName')
            .populate('assignedTo.user', 'username fullName')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: tasks.length,
            data: tasks
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;

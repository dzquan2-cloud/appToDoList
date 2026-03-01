require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const connectDB = require('./config/database');

// Import routes
const userRoutes = require('./routes/userRoutes');
const taskRoutes = require('./routes/taskRoutes');

const app = express();

// Kết nối MongoDB
connectDB();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session
app.use(session({
    secret: process.env.SESSION_SECRET || 'todo_app_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 24 * 60 * 60 * 1000 // 24 giờ
    }
}));

// Middleware để truyền user vào views
app.use((req, res, next) => {
    res.locals.user = {
        userId: req.session.userId,
        username: req.session.username,
        role: req.session.role
    };
    next();
});

// View engine - EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);

// ============ VIEW ROUTES (Level 2 & 3) ============

const Task = require('./models/Task');
const User = require('./models/User');

// Middleware kiểm tra đăng nhập cho views
const viewAuthMiddleware = (req, res, next) => {
    if (!req.session.userId) {
        return res.redirect('/login');
    }
    next();
};

// Trang chủ
app.get('/', (req, res) => {
    if (req.session.userId) {
        return res.redirect('/tasks');
    }
    res.redirect('/login');
});

// Trang đăng nhập
app.get('/login', (req, res) => {
    if (req.session.userId) {
        return res.redirect('/tasks');
    }
    res.render('login', { error: null });
});

// Xử lý đăng nhập
app.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });

        if (!user || !(await user.comparePassword(password))) {
            return res.render('login', { error: 'Username hoặc password không đúng' });
        }

        req.session.userId = user._id;
        req.session.username = user.username;
        req.session.role = user.role;
        req.session.fullName = user.fullName;

        res.redirect('/tasks');
    } catch (error) {
        res.render('login', { error: error.message });
    }
});

// Trang đăng ký
app.get('/register', (req, res) => {
    if (req.session.userId) {
        return res.redirect('/tasks');
    }
    res.render('register', { error: null });
});

// Xử lý đăng ký
app.post('/register', async (req, res) => {
    try {
        const { username, password, fullName } = req.body;

        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.render('register', { error: 'Username đã tồn tại' });
        }

        const user = new User({
            username,
            password,
            fullName,
            role: 'normal'
        });

        await user.save();

        req.session.userId = user._id;
        req.session.username = user.username;
        req.session.role = user.role;
        req.session.fullName = user.fullName;

        res.redirect('/tasks');
    } catch (error) {
        res.render('register', { error: error.message });
    }
});

// Đăng xuất
app.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
});

// Trang danh sách task (Level 2)
app.get('/tasks', viewAuthMiddleware, async (req, res) => {
    try {
        // Lấy task của user hiện tại
        const myTasks = await Task.find({ createdBy: req.session.userId })
            .populate('createdBy', 'username fullName')
            .populate('assignedTo.user', 'username fullName')
            .sort({ createdAt: -1 });

        // Lấy task được phân công
        const assignedTasks = await Task.find({
            'assignedTo.user': req.session.userId
        })
            .populate('createdBy', 'username fullName')
            .populate('assignedTo.user', 'username fullName')
            .sort({ createdAt: -1 });

        // Tính tiến độ cho mỗi task
        const tasksWithProgress = myTasks.map(task => {
            const total = task.assignedTo.length;
            const completed = task.assignedTo.filter(a => a.isCompleted).length;
            const percent = total > 0 ? Math.round((completed / total) * 100) : (task.isCompleted ? 100 : 0);
            return {
                ...task.toObject(),
                progress: { total, completed, percent }
            };
        });

        const assignedWithProgress = assignedTasks.map(task => {
            const total = task.assignedTo.length;
            const completed = task.assignedTo.filter(a => a.isCompleted).length;
            const percent = total > 0 ? Math.round((completed / total) * 100) : (task.isCompleted ? 100 : 0);
            const myAssignment = task.assignedTo.find(a => a.user._id.toString() === req.session.userId.toString());
            return {
                ...task.toObject(),
                progress: { total, completed, percent },
                myCompleted: myAssignment ? myAssignment.isCompleted : false
            };
        });

        // Lấy danh sách users để phân công (chỉ admin)
        let users = [];
        if (req.session.role === 'admin') {
            users = await User.find({ _id: { $ne: req.session.userId } }).select('-password');
        }

        res.render('tasks', {
            myTasks: tasksWithProgress,
            assignedTasks: assignedWithProgress,
            users,
            success: req.query.success,
            error: req.query.error
        });
    } catch (error) {
        res.render('tasks', {
            myTasks: [],
            assignedTasks: [],
            users: [],
            error: error.message
        });
    }
});

// Thêm task mới
app.post('/tasks', viewAuthMiddleware, async (req, res) => {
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
        res.redirect('/tasks?success=Tạo task thành công');
    } catch (error) {
        res.redirect('/tasks?error=' + encodeURIComponent(error.message));
    }
});

// Đánh dấu task hoàn thành
app.post('/tasks/:id/complete', viewAuthMiddleware, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.redirect('/tasks?error=Không tìm thấy task');
        }

        // Nếu là task được phân công
        const assignment = task.assignedTo.find(
            a => a.user.toString() === req.session.userId.toString()
        );

        if (assignment) {
            assignment.isCompleted = true;
            assignment.completedAt = new Date();
        } else if (task.createdBy.toString() === req.session.userId.toString()) {
            task.isCompleted = true;
            task.completedAt = new Date();
        }

        await task.save();
        res.redirect('/tasks?success=Đã đánh dấu hoàn thành');
    } catch (error) {
        res.redirect('/tasks?error=' + encodeURIComponent(error.message));
    }
});

// Xóa task
app.post('/tasks/:id/delete', viewAuthMiddleware, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.redirect('/tasks?error=Không tìm thấy task');
        }

        if (task.createdBy.toString() !== req.session.userId.toString() && req.session.role !== 'admin') {
            return res.redirect('/tasks?error=Bạn không có quyền xóa task này');
        }

        await Task.findByIdAndDelete(req.params.id);
        res.redirect('/tasks?success=Xóa task thành công');
    } catch (error) {
        res.redirect('/tasks?error=' + encodeURIComponent(error.message));
    }
});

// Phân công task (Level 3 - Admin only)
app.post('/tasks/:id/assign', viewAuthMiddleware, async (req, res) => {
    try {
        if (req.session.role !== 'admin') {
            return res.redirect('/tasks?error=Chỉ admin mới có quyền phân công');
        }

        const { userIds } = req.body;
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.redirect('/tasks?error=Không tìm thấy task');
        }

        const userIdArray = Array.isArray(userIds) ? userIds : [userIds];

        for (const userId of userIdArray) {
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
        res.redirect('/tasks?success=Phân công thành công');
    } catch (error) {
        res.redirect('/tasks?error=' + encodeURIComponent(error.message));
    }
});

// Khởi động server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server đang chạy tại http://localhost:${PORT}`);
});

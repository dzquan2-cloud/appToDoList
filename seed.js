/**
 * Script tạo dữ liệu mẫu
 * Chạy: node seed.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Task = require('./models/Task');

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/todo_app');
        console.log('MongoDB Connected');
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
};

const seedData = async () => {
    try {
        await connectDB();

        // Xóa dữ liệu cũ
        await User.deleteMany({});
        await Task.deleteMany({});
        console.log('Đã xóa dữ liệu cũ');

        // Tạo users
        const users = await User.create([
            {
                username: 'admin',
                password: 'admin123',
                fullName: 'Nguyễn Admin',
                role: 'admin'
            },
            {
                username: 'nguyenquan',
                password: '123456',
                fullName: 'Nguyễn Duy Quân',
                role: 'normal'
            },
            {
                username: 'tranthi',
                password: '123456',
                fullName: 'Trần Thị B',
                role: 'normal'
            },
            {
                username: 'nguyenthic',
                password: '123456',
                fullName: 'Nguyễn Thị C',
                role: 'normal'
            },
            {
                username: 'ledinhd',
                password: '123456',
                fullName: 'Lê Đình D',
                role: 'normal'
            }
        ]);

        console.log('Đã tạo users:');
        users.forEach(u => {
            console.log(`  - ${u.username} (${u.fullName}) - Role: ${u.role}`);
        });

        // Tạo tasks
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const tasks = await Task.create([
            {
                title: 'Hoàn thành báo cáo tuần',
                description: 'Viết báo cáo công việc tuần này',
                createdBy: users[0]._id, // admin
                priority: 'high',
                dueDate: tomorrow
            },
            {
                title: 'Họp team buổi sáng',
                description: 'Họp standup meeting',
                createdBy: users[0]._id,
                priority: 'medium',
                isCompleted: true,
                completedAt: today
            },
            {
                title: 'Review code project',
                description: 'Review pull request #123',
                createdBy: users[1]._id, // nguyenvan
                priority: 'high'
            },
            {
                title: 'Viết unit test',
                description: 'Thêm unit test cho module user',
                createdBy: users[1]._id,
                priority: 'medium'
            },
            {
                title: 'Fix bug login',
                description: 'Sửa lỗi đăng nhập sai password',
                createdBy: users[2]._id, // tranthi
                priority: 'high',
                isCompleted: true,
                completedAt: today
            },
            {
                title: 'Update documentation',
                description: 'Cập nhật tài liệu API',
                createdBy: users[3]._id, // nguyenthic
                priority: 'low'
            },
            {
                title: 'Dọn dẹp code',
                description: 'Refactor và clean up code cũ',
                createdBy: users[4]._id, // ledinhd
                priority: 'low'
            }
        ]);

        console.log(`\nĐã tạo ${tasks.length} tasks`);

        // Tạo task với multi-user assignment
        const multiUserTask = new Task({
            title: 'Dự án chung - Phát triển tính năng mới',
            description: 'Task cần nhiều người cùng hoàn thành',
            createdBy: users[0]._id,
            priority: 'high',
            dueDate: tomorrow,
            assignedTo: [
                { user: users[1]._id, isCompleted: false },
                { user: users[2]._id, isCompleted: true, completedAt: today },
                { user: users[3]._id, isCompleted: false }
            ]
        });
        await multiUserTask.save();
        console.log('\nĐã tạo task với multi-user assignment');

        console.log('\n========================================');
        console.log('THÔNG TIN ĐĂNG NHẬP:');
        console.log('========================================');
        console.log('Admin:');
        console.log('  Username: admin');
        console.log('  Password: admin123');
        console.log('\nUser thường:');
        console.log('  Username: nguyenquan');
        console.log('  Password: 123456');
        console.log('========================================');
        console.log('\nSeed data hoàn tất!');

        process.exit(0);
    } catch (error) {
        console.error('Error seeding data:', error);
        process.exit(1);
    }
};

seedData();

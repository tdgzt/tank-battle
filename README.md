# 🎮 坦克大战 (Tank Battle)

一个使用 HTML5 Canvas、CSS3 和原生 JavaScript 实现的经典坦克大战游戏。

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)

## 🕹️ 游戏玩法

- **移动**：方向键 ↑↓←→ 或 WASD
- **射击**：空格键 或 J 键
- **开始/重开**：Enter 键
- **暂停**：P 键
- **移动端**：支持触屏滑动移动，点击/双指射击

## 🎯 游戏目标

- 控制你的坦克消灭所有敌方坦克
- 保护底部中央的基地（黄色鹰徽）
- 击毁砖墙可以开路，钢墙无法破坏
- 每过一关敌人数量和速度都会增加

## 📁 文件结构

```
.
├── index.html    # 游戏页面结构
├── style.css     # 游戏样式
├── game.js       # 游戏逻辑
└── README.md     # 项目说明
```

## 🚀 本地运行

直接用浏览器打开 `index.html` 即可开始游戏：

```bash
# 方式一：双击 index.html

# 方式二：使用本地服务器
python -m http.server 8000
# 然后访问 http://localhost:8000
```

## 🌐 在线试玩

通过 GitHub Pages 访问：[https://你的用户名.github.io/仓库名](https://你的用户名.github.io/仓库名)

## 📝 功能特性

- ✅ 玩家坦克移动与射击
- ✅ 敌方坦克 AI（自动移动、射击）
- ✅ 砖墙与钢墙碰撞检测
- ✅ 基地保护机制
- ✅ 分数、生命、关卡系统
- ✅ 爆炸特效与粒子效果
- ✅ 响应式布局
- ✅ 移动端触屏支持

## 📄 许可

MIT License - 可自由学习、修改和分发。

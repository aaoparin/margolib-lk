const express = require('express');
const { MongoClient } = require('mongodb');
const multer = require('multer');
const path = require('path');
const { Telegraf } = require('telegraf');
const fs = require('fs').promises;
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Настройка middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Настройка Multer для загрузки файлов
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// Подключение к MongoDB
let db;
const connectDB = async () => {
  try {
    const client = new MongoClient(process.env.MONGODB_URI);
    await client.connect();
    db = client.db('margolib_lk');
    console.log('✅ Connected to MongoDB');
    
    // Создаем индексы
    await db.collection('books').createIndex({ title: 'text', author: 'text' });
    await db.collection('users').createIndex({ userId: 1 }, { unique: true });
    
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// Инициализация Telegram бота
const bot = new Telegraf(process.env.BOT_TOKEN);

// Коллекции MongoDB
const getBooks = () => db.collection('books');
const getUsers = () => db.collection('users');
const getDonations = () => db.collection('donations');
const getBookRequests = () => db.collection('book_requests');

// ======================
// 📚 ГЛАВНЫЕ РОУТЫ САЙТА
// ======================

// Главная страница
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="ru">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>📚 Библиотека Марго - Обучение детей на Шри-Ланке</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
          color: white;
          line-height: 1.6;
        }
        .container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px;
        }
        header {
          text-align: center;
          padding: 40px 20px;
        }
        .logo {
          font-size: 48px;
          margin-bottom: 20px;
        }
        h1 {
          font-size: 3rem;
          margin-bottom: 20px;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        .subtitle {
          font-size: 1.5rem;
          opacity: 0.9;
          margin-bottom: 40px;
        }
        .stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 20px;
          margin: 40px 0;
        }
        .stat-card {
          background: rgba(255,255,255,0.1);
          backdrop-filter: blur(10px);
          border-radius: 20px;
          padding: 30px;
          text-align: center;
          border: 1px solid rgba(255,255,255,0.2);
        }
        .stat-number {
          font-size: 2.5rem;
          font-weight: bold;
          margin-bottom: 10px;
        }
        .features {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 30px;
          margin: 60px 0;
        }
        .feature-card {
          background: white;
          color: #333;
          border-radius: 15px;
          padding: 30px;
          text-align: center;
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
        }
        .feature-icon {
          font-size: 40px;
          margin-bottom: 20px;
        }
        .cta-buttons {
          display: flex;
          gap: 20px;
          justify-content: center;
          flex-wrap: wrap;
          margin: 40px 0;
        }
        .btn {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 18px 36px;
          font-size: 1.1rem;
          font-weight: 600;
          text-decoration: none;
          border-radius: 50px;
          transition: all 0.3s ease;
          border: none;
          cursor: pointer;
        }
        .btn-telegram {
          background: #0088cc;
          color: white;
        }
        .btn-donate {
          background: #FF6B6B;
          color: white;
        }
        .btn-donate-book {
          background: #4CAF50;
          color: white;
        }
        .btn:hover {
          transform: translateY(-3px);
          box-shadow: 0 10px 20px rgba(0,0,0,0.2);
        }
        .how-it-works {
          background: rgba(255,255,255,0.9);
          color: #333;
          border-radius: 20px;
          padding: 40px;
          margin: 40px 0;
        }
        footer {
          text-align: center;
          padding: 40px 20px;
          margin-top: 60px;
          border-top: 1px solid rgba(255,255,255,0.2);
        }
        @media (max-width: 768px) {
          h1 { font-size: 2rem; }
          .subtitle { font-size: 1.2rem; }
          .cta-buttons { flex-direction: column; }
          .btn { width: 100%; justify-content: center; }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <header>
          <div class="logo">📚</div>
          <h1>Библиотека Марго</h1>
          <p class="subtitle">Читай книги. Помогай детям на Шри-Ланке учить английский</p>
          
          <div class="cta-buttons">
            <a href="https://t.me/MargoLibLK_bot" class="btn btn-telegram" target="_blank">
              <span>📱</span> Открыть в Telegram
            </a>
            <a href="/donate" class="btn btn-donate">
              <span>❤️</span> Сделать пожертвование
            </a>
            <a href="/donate-book" class="btn btn-donate-book">
              <span>📖</span> Подарить книгу
            </a>
          </div>
        </header>
        
        <div class="stats" id="stats">
          <!-- Статистика загрузится через JavaScript -->
          <div class="stat-card">
            <div class="stat-number">...</div>
            <div>Книг в библиотеке</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">...</div>
            <div>Собрано средств</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">...</div>
            <div>Детей учатся</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">...</div>
            <div>Читателей</div>
          </div>
        </div>
        
        <div class="features">
          <div class="feature-card">
            <div class="feature-icon">📖</div>
            <h3>Берите книги</h3>
            <p>Выбирайте из нашей коллекции книг на разных языках</p>
          </div>
          <div class="feature-card">
            <div class="feature-icon">💵</div>
            <h3>Пожертвуйте любую сумму</h3>
            <p>После прочтения сделайте пожертвование наличными</p>
          </div>
          <div class="feature-card">
            <div class="feature-icon">👨‍🎓</div>
            <h3>Помогите детям</h3>
            <p>Все средства идут на обучение английскому на Шри-Ланке</p>
          </div>
        </div>
        
        <div class="how-it-works">
          <h2 style="text-align: center; margin-bottom: 30px;">🎯 Как это работает?</h2>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px;">
            <div style="text-align: center; padding: 20px;">
              <div style="font-size: 2rem; margin-bottom: 10px;">1</div>
              <h4>Найдите нас в Telegram</h4>
              <p>Перейдите в бота @MargoLibLK_bot</p>
            </div>
            <div style="text-align: center; padding: 20px;">
              <div style="font-size: 2rem; margin-bottom: 10px;">2</div>
              <h4>Выберите книгу</h4>
              <p>Просмотрите каталог и выберите понравившуюся книгу</p>
            </div>
            <div style="text-align: center; padding: 20px;">
              <div style="font-size: 2rem; margin-bottom: 10px;">3</div>
              <h4>Прочитайте</h4>
              <p>Читайте онлайн или заберите книгу физически</p>
            </div>
            <div style="text-align: center; padding: 20px;">
              <div style="font-size: 2rem; margin-bottom: 10px;">4</div>
              <h4>Сделайте пожертвование</h4>
              <p>Любую сумму наличными или подарите свои книги</p>
            </div>
          </div>
        </div>
        
        <div style="text-align: center; margin: 60px 0;">
          <h2 style="margin-bottom: 30px;">📍 Где найти нас?</h2>
          <div style="display: inline-block; background: white; color: #333; padding: 30px; border-radius: 15px; max-width: 500px;">
            <p><strong>📱 Telegram бот:</strong> @MargoLibLK_bot</p>
            <p><strong>🏢 Адрес для книг:</strong> [Ваш адрес для приема книг]</p>
            <p><strong>💵 Прием наличных:</strong> [Место/способ приема]</p>
            <p><strong>⏰ Время работы:</strong> [Укажите время]</p>
          </div>
        </div>
        
        <footer>
          <p>© 2024 Библиотека Марго. Все средства идут на обучение детей английскому на Шри-Ланке</p>
          <p style="margin-top: 20px; opacity: 0.8;">
            <a href="/admin" style="color: white; text-decoration: none;">👑 Админ панель</a> | 
            <a href="/catalog" style="color: white; text-decoration: none;">📚 Каталог книг</a> | 
            <a href="/contacts" style="color: white; text-decoration: none;">📞 Контакты</a>
          </p>
        </footer>
      </div>
      
      <script>
        // Загрузка статистики
        async function loadStats() {
          try {
            const response = await fetch('/api/stats');
            const stats = await response.json();
            
            document.querySelectorAll('.stat-card')[0].querySelector('.stat-number').textContent = stats.totalBooks || '50+';
            document.querySelectorAll('.stat-card')[1].querySelector('.stat-number').textContent = (stats.totalDonations || '25,000') + ' ₽';
            document.querySelectorAll('.stat-card')[2].querySelector('.stat-number').textContent = stats.childrenHelped || '50+';
            document.querySelectorAll('.stat-card')[3].querySelector('.stat-number').textContent = stats.totalReaders || '100+';
          } catch (error) {
            console.error('Error loading stats:', error);
          }
        }
        
        loadStats();
      </script>
    </body>
    </html>
  `);
});

// ======================
// 📚 КАТАЛОГ КНИГ
// ======================
app.get('/catalog', async (req, res) => {
  try {
    const books = await getBooks().find({}).sort({ addedAt: -1 }).limit(50).toArray();
    
    let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>📚 Каталог книг - Библиотека Марго</title>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: Arial, sans-serif; background: #f5f5f5; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        .books-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 25px; margin-top: 30px; }
        .book-card { background: white; border-radius: 15px; overflow: hidden; box-shadow: 0 5px 15px rgba(0,0,0,0.1); transition: transform 0.3s; }
        .book-card:hover { transform: translateY(-5px); }
        .book-image { height: 200px; background: #ddd; display: flex; align-items: center; justify-content: center; font-size: 60px; }
        .book-info { padding: 20px; }
        .book-title { font-size: 1.2rem; font-weight: bold; margin-bottom: 10px; color: #333; }
        .book-author { color: #666; margin-bottom: 10px; }
        .book-description { color: #777; font-size: 0.9rem; margin-bottom: 15px; line-height: 1.5; }
        .book-actions { display: flex; gap: 10px; }
        .btn { padding: 10px 20px; border-radius: 25px; text-decoration: none; font-weight: bold; display: inline-block; }
        .btn-take { background: #4CAF50; color: white; }
        .btn-donate { background: #FF6B6B; color: white; }
        .back-btn { display: inline-block; margin: 20px 0; padding: 10px 20px; background: #333; color: white; text-decoration: none; border-radius: 5px; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>📚 Каталог книг</h1>
        <p>Выберите книгу для чтения</p>
        <a href="/" class="back-btn">← На главную</a>
      </div>
      <div class="container">
        <div class="books-grid">
    `;
    
    books.forEach(book => {
      html += `
        <div class="book-card">
          <div class="book-image">📖</div>
          <div class="book-info">
            <div class="book-title">${book.title}</div>
            <div class="book-author">👤 ${book.author}</div>
            <div class="book-description">${book.description?.substring(0, 100)}...</div>
            <div class="book-actions">
              <a href="https://t.me/MargoLibLK_bot?start=book_${book._id}" class="btn btn-take" target="_blank">Взять книгу</a>
              <a href="/donate?book=${book._id}" class="btn btn-donate">Пожертвовать</a>
            </div>
          </div>
        </div>
      `;
    });
    
    html += `
        </div>
        <div style="text-align: center; margin: 40px 0;">
          <p>Чтобы взять книгу, нажмите "Взять книгу" и откроется Telegram бот</p>
          <a href="https://t.me/MargoLibLK_bot" style="display: inline-block; margin-top: 20px; padding: 15px 30px; background: #0088cc; color: white; text-decoration: none; border-radius: 25px; font-size: 1.1rem;">
            📱 Открыть бота в Telegram
          </a>
        </div>
      </div>
    </body>
    </html>
    `;
    
    res.send(html);
  } catch (error) {
    res.status(500).send('Ошибка загрузки каталога');
  }
});

// ======================
// ❤️ СТРАНИЦА ПОЖЕРТВОВАНИЙ
// ======================
app.get('/donate', (req, res) => {
  const bookId = req.query.book || '';
  
  res.send(`
  <!DOCTYPE html>
  <html>
  <head>
    <title>❤️ Сделать пожертвование - Библиотека Марго</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: Arial, sans-serif; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); min-height: 100vh; }
      .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
      .card { background: white; border-radius: 20px; padding: 40px; box-shadow: 0 20px 40px rgba(0,0,0,0.1); }
      h1 { color: #333; margin-bottom: 20px; text-align: center; }
      .method { background: #f8f9fa; border-radius: 15px; padding: 25px; margin-bottom: 20px; border-left: 5px solid #FF6B6B; }
      .method h3 { color: #333; margin-bottom: 15px; }
      .method p { color: #666; line-height: 1.6; margin-bottom: 15px; }
      .contact-info { background: #e3f2fd; padding: 15px; border-radius: 10px; margin-top: 15px; }
      .back-btn { display: inline-block; margin-top: 30px; padding: 12px 25px; background: #333; color: white; text-decoration: none; border-radius: 25px; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="card">
        <h1>❤️ Сделать пожертвование</h1>
        <p style="text-align: center; color: #666; margin-bottom: 30px;">Спасибо за желание помочь детям на Шри-Ланке!</p>
        
        <div class="method">
          <h3>💵 Наличными</h3>
          <p>Вы можете передать наличные деньги:</p>
          <div class="contact-info">
            <p><strong>📍 Адрес:</strong> [Укажите адрес где принимаете наличные]</p>
            <p><strong>⏰ Время:</strong> [Укажите время приема]</p>
            <p><strong>📞 Контакт:</strong> [Ваш телефон для связи]</p>
          </div>
          <p style="margin-top: 15px;"><em>После передачи средств, сообщите нам в Telegram боте для учета</em></p>
        </div>
        
        <div class="method">
          <h3>📖 Книгами</h3>
          <p>Принимаем книги в хорошем состоянии:</p>
          <div class="contact-info">
            <p><strong>📚 Какие книги:</strong> Художественная литература, детские книги, учебники английского</p>
            <p><strong>📍 Адрес:</strong> [Адрес приема книг]</p>
            <p><strong>📞 Контакт:</strong> [Телефон для согласования]</p>
          </div>
        </div>
        
        <div class="method">
          <h3>📱 Через Telegram бота</h3>
          <p>Отметьте пожертвование в нашем боте для учета:</p>
          <div style="text-align: center; margin: 20px 0;">
            <a href="https://t.me/MargoLibLK_bot" style="display: inline-block; padding: 15px 30px; background: #0088cc; color: white; text-decoration: none; border-radius: 25px; font-size: 1.1rem;">
              📱 Открыть бота для учета пожертвования
            </a>
          </div>
        </div>
        
        <div style="text-align: center;">
          <a href="/" class="back-btn">← Вернуться на главную</a>
        </div>
      </div>
    </div>
  </body>
  </html>
  `);
});

// ======================
// 📖 ПОЖЕРТВОВАТЬ КНИГУ
// ======================
app.get('/donate-book', (req, res) => {
  res.send(`
  <!DOCTYPE html>
  <html>
  <head>
    <title>📖 Подарить книгу - Библиотека Марго</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: Arial, sans-serif; background: #f5f5f5; min-height: 100vh; }
      .container { max-width: 800px; margin: 0 auto; padding: 40px 20px; }
      .card { background: white; border-radius: 20px; padding: 40px; box-shadow: 0 10px 30px rgba(0,0,0,0.1); }
      h1 { color: #333; margin-bottom: 20px; text-align: center; }
      .form-group { margin-bottom: 25px; }
      label { display: block; margin-bottom: 8px; font-weight: bold; color: #555; }
      input, textarea, select { width: 100%; padding: 15px; border: 2px solid #ddd; border-radius: 10px; font-size: 16px; }
      textarea { height: 150px; resize: vertical; }
      .btn-submit { background: #4CAF50; color: white; padding: 18px 40px; border: none; border-radius: 25px; font-size: 1.1rem; cursor: pointer; width: 100%; }
      .btn-submit:hover { background: #45a049; }
      .requirements { background: #f0f9ff; padding: 20px; border-radius: 10px; margin: 30px 0; }
      .back-btn { display: inline-block; margin-top: 30px; padding: 12px 25px; background: #333; color: white; text-decoration: none; border-radius: 25px; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="card">
        <h1>📖 Подарить книгу библиотеке</h1>
        <p style="text-align: center; color: #666; margin-bottom: 30px;">Заполните форму, чтобы подарить книгу</p>
        
        <div class="requirements">
          <h3 style="margin-bottom: 15px;">📋 Требования к книгам:</h3>
          <ul style="padding-left: 20px; color: #555; line-height: 1.8;">
            <li>Книги должны быть в хорошем состоянии</li>
            <li>Предпочтительно: художественная литература, детские книги, учебники английского</li>
            <li>Принимаем книги на русском и английском языках</li>
            <li>Энциклопедии и научную литературу - по согласованию</li>
          </ul>
        </div>
        
        <form action="/api/donate-book" method="POST" enctype="multipart/form-data">
          <div class="form-group">
            <label for="title">Название книги *</label>
            <input type="text" id="title" name="title" required>
          </div>
          
          <div class="form-group">
            <label for="author">Автор</label>
            <input type="text" id="author" name="author">
          </div>
          
          <div class="form-group">
            <label for="condition">Состояние книги *</label>
            <select id="condition" name="condition" required>
              <option value="">Выберите состояние</option>
              <option value="new">Новая</option>
              <option value="excellent">Отличное</option>
              <option value="good">Хорошее</option>
              <option value="satisfactory">Удовлетворительное</option>
            </select>
          </div>
          
          <div class="form-group">
            <label for="language">Язык книги *</label>
            <select id="language" name="language" required>
              <option value="">Выберите язык</option>
              <option value="russian">Русский</option>
              <option value="english">Английский</option>
              <option value="other">Другой</option>
            </select>
          </div>
          
          <div class="form-group">
            <label for="description">Описание (жанр, о чем книга)</label>
            <textarea id="description" name="description"></textarea>
          </div>
          
          <div class="form-group">
            <label for="name">Ваше имя *</label>
            <input type="text" id="name" name="name" required>
          </div>
          
          <div class="form-group">
            <label for="phone">Телефон для связи *</label>
            <input type="tel" id="phone" name="phone" required>
          </div>
          
          <div class="form-group">
            <label for="photo">Фото книги (если есть)</label>
            <input type="file" id="photo" name="photo" accept="image/*">
          </div>
          
          <button type="submit" class="btn-submit">📨 Отправить заявку</button>
        </form>
        
        <div style="margin-top: 30px; padding: 20px; background: #f9f9f9; border-radius: 10px;">
          <p><strong>📞 Контакт для передачи книг:</strong></p>
          <p>📍 Адрес: [Ваш адрес для приема книг]</p>
          <p>⏰ Время приема: [Укажите время]</p>
          <p>📱 Телефон: [Ваш телефон]</p>
        </div>
        
        <div style="text-align: center;">
          <a href="/" class="back-btn">← Вернуться на главную</a>
        </div>
      </div>
    </div>
  </body>
  </html>
  `);
});

// ======================
// 👑 АДМИН ПАНЕЛЬ
// ======================
app.get('/admin', (req, res) => {
  res.send(`
  <!DOCTYPE html>
  <html>
  <head>
    <title>👑 Админ панель - Библиотека Марго</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: Arial, sans-serif; background: #1a1a2e; color: white; min-height: 100vh; }
      .container { max-width: 1000px; margin: 0 auto; padding: 40px 20px; }
      .login-form { background: #16213e; border-radius: 15px; padding: 40px; max-width: 400px; margin: 100px auto; }
      input { width: 100%; padding: 15px; margin: 10px 0; border: none; border-radius: 8px; }
      .btn { background: #0f3460; color: white; padding: 15px; border: none; border-radius: 8px; cursor: pointer; width: 100%; }
      .hidden { display: none; }
    </style>
    <script>
      function checkPassword() {
        const password = document.getElementById('password').value;
        if (password === '${process.env.ADMIN_PASSWORD}') {
          document.getElementById('login').classList.add('hidden');
          document.getElementById('dashboard').classList.remove('hidden');
          loadAdminData();
        } else {
          alert('Неверный пароль');
        }
        return false;
      }
      
      async function loadAdminData() {
        try {
          const response = await fetch('/api/admin/stats');
          const data = await response.json();
          
          document.getElementById('stats').innerHTML = \`
            <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin: 30px 0;">
              <div style="background: #0f3460; padding: 20px; border-radius: 10px; text-align: center;">
                <div style="font-size: 2rem;">\${data.totalBooks || 0}</div>
                <div>Книг</div>
              </div>
              <div style="background: #0f3460; padding: 20px; border-radius: 10px; text-align: center;">
                <div style="font-size: 2rem;">\${data.totalUsers || 0}</div>
                <div>Пользователей</div>
              </div>
              <div style="background: #0f3460; padding: 20px; border-radius: 10px; text-align: center;">
                <div style="font-size: 2rem;">\${data.totalDonations || 0} ₽</div>
                <div>Пожертвований</div>
              </div>
              <div style="background: #0f3460; padding: 20px; border-radius: 10px; text-align: center;">
                <div style="font-size: 2rem;">\${data.pendingBooks || 0}</div>
                <div>Заявок на книги</div>
              </div>
            </div>
          \`;
        } catch (error) {
          console.error('Error loading admin data:', error);
        }
      }
    </script>
  </head>
  <body>
    <div class="container">
      <div id="login" class="login-form">
        <h2 style="text-align: center; margin-bottom: 30px;">👑 Админ панель</h2>
        <form onsubmit="return checkPassword()">
          <input type="password" id="password" placeholder="Введите пароль" required>
          <button type="submit" class="btn">Войти</button>
        </form>
      </div>
      
      <div id="dashboard" class="hidden">
        <h1>Панель управления библиотекой</h1>
        <div id="stats"></div>
        
        <div style="margin-top: 40px;">
          <h3>Быстрые действия:</h3>
          <div style="display: flex; gap: 15px; margin-top: 20px;">
            <a href="/admin/add-book" style="background: #4CAF50; color: white; padding: 15px 25px; border-radius: 8px; text-decoration: none;">➕ Добавить книгу</a>
            <a href="/api/admin/export-books" style="background: #2196F3; color: white; padding: 15px 25px; border-radius: 8px; text-decoration: none;">📊 Экспорт данных</a>
            <a href="/" style="background: #FF9800; color: white; padding: 15px 25px; border-radius: 8px; text-decoration: none;">🏠 На сайт</a>
          </div>
        </div>
      </div>
    </div>
  </body>
  </html>
  `);
});

// ======================
// 📞 КОНТАКТЫ
// ======================
app.get('/contacts', (req, res) => {
  res.send(`
  <!DOCTYPE html>
  <html>
  <head>
    <title>📞 Контакты - Библиотека Марго</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: Arial, sans-serif; background: #f5f5f5; }
      .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }
      .container { max-width: 800px; margin: 0 auto; padding: 20px; }
      .contact-card { background: white; border-radius: 15px; padding: 30px; margin: 20px 0; box-shadow: 0 5px 15px rgba(0,0,0,0.1); }
      .back-btn { display: inline-block; margin: 20px 0; padding: 10px 20px; background: #333; color: white; text-decoration: none; border-radius: 5px; }
    </style>
  </head>
  <body>
    <div class="header">
      <h1>📞 Контакты</h1>
      <p>Свяжитесь с нами</p>
      <a href="/" class="back-btn">← На главную</a>
    </div>
    <div class="container">
      <div class="contact-card
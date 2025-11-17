const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// データベースファイルのパス
const DB_PATH = path.join(__dirname, 'database.sqlite');

// データベース接続
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('データベース接続エラー:', err);
  } else {
    console.log('✅ データベースに接続しました');
  }
});

// データベース初期化
function initDatabase() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // usersテーブル
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          student_id TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          display_name TEXT NOT NULL,
          color TEXT DEFAULT '#3B82F6',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // schedulesテーブル
      db.run(`
        CREATE TABLE IF NOT EXISTS schedules (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          preset_id INTEGER NOT NULL,
          day_index INTEGER NOT NULL,
          period_index INTEGER NOT NULL,
          subject TEXT NOT NULL,
          memo TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id),
          FOREIGN KEY (preset_id) REFERENCES presets(id)
        )
      `);

      // presetsテーブル
      db.run(`
        CREATE TABLE IF NOT EXISTS presets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          preset_name TEXT NOT NULL,
          is_active BOOLEAN DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(id)
        )
      `);

      // groupsテーブル
      db.run(`
        CREATE TABLE IF NOT EXISTS groups (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          group_name TEXT NOT NULL,
          group_code TEXT UNIQUE NOT NULL,
          member_limit INTEGER DEFAULT 10,
          created_by INTEGER NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (created_by) REFERENCES users(id)
        )
      `);

      // group_membersテーブル
      db.run(`
        CREATE TABLE IF NOT EXISTS group_members (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          group_id INTEGER NOT NULL,
          user_id INTEGER NOT NULL,
          joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (group_id) REFERENCES groups(id),
          FOREIGN KEY (user_id) REFERENCES users(id),
          UNIQUE(group_id, user_id)
        )
      `, (err) => {
        if (err) {
          reject(err);
        } else {
          console.log('✅ テーブルを作成しました');
          resolve();
        }
      });
    });
  });
}

// データベースのエクスポート
module.exports = { db, initDatabase };
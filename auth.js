const jwt = require('jsonwebtoken');

// JWT秘密鍵（本番環境では環境変数から読み込む）
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

// 認証チェックミドルウェア
function authenticateToken(req, res, next) {
  // Authorizationヘッダーからトークン取得
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: '認証トークンが必要です' 
    });
  }

  // トークン検証
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ 
        success: false, 
        message: '無効なトークンです' 
      });
    }

    // リクエストにユーザー情報を追加
    req.user = user;
    next();
  });
}

// トークン生成
function generateToken(user) {
  return jwt.sign(
    { 
      id: user.id, 
      student_id: user.student_id 
    },
    JWT_SECRET,
    { expiresIn: '7d' } // 7日間有効
  );
}

module.exports = { authenticateToken, generateToken, JWT_SECRET };
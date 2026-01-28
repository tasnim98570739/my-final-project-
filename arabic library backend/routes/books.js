const express = require('express');
const router = express.Router();
const db = require('../config/database');
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const upload = require('../config/upload');

// Get all books with pagination
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const category = req.query.category;
    const search = req.query.search;

     let query = `
      SELECT b.*, c.name_ar as category_name, u.username as uploader_name,
      COUNT(DISTINCT r.id) as reviews_count,
      AVG(r.rating) as average_rating
      FROM books b
      LEFT JOIN categories c ON b.category_id = c.id
      LEFT JOIN users u ON b.uploader_id = u.id
      LEFT JOIN reviews r ON b.id = r.book_id
    `;
     let whereClauses = [];
    let params = [];
    
    if (category) {
      whereClauses.push('b.category_id = ?');
      params.push(category);
    }
    
    if (search) {
      whereClauses.push('(b.title_ar LIKE ? OR b.author_ar LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    
    if (whereClauses.length > 0) {
      query += ' WHERE ' + whereClauses.join(' AND ');
    }

     query += ' GROUP BY b.id ORDER BY b.created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    
    const [books] = await db.execute(query, params);
    
    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM books';
    if (whereClauses.length > 0) {
      countQuery += ' WHERE ' + whereClauses.join(' AND ');
    }
    const [countResult] = await db.execute(countQuery, params.slice(0, -2));
    
    res.json({
      books,
      pagination: {
        total: countResult[0].total,
        page,
        limit,
         totalPages: Math.ceil(countResult[0].total / limit)
      }
    });
    
  } catch (error) {
    res.status(500).json({ message: 'خطأ في الخادم' });
  }
});
// Get single book
router.get('/:id', async (req, res) => {
  try {
    const [books] = await db.execute(
      `SELECT b.*, c.name_ar as category_name, u.username as uploader_name,
      AVG(r.rating) as average_rating,
      COUNT(r.id) as reviews_count
      FROM books b
      LEFT JOIN categories c ON b.category_id = c.id
      LEFT JOIN users u ON b.uploader_id = u.id
      LEFT JOIN reviews r ON b.id = r.book_id
      WHERE b.id = ?
      GROUP BY b.id`,
      [req.params.id]
    );
     if (books.length === 0) {
      return res.status(404).json({ message: 'الكتاب غير موجود' });
    }
    
    // Get reviews for this book
    const [reviews] = await db.execute(
      `SELECT r.*, u.username, u.profile_image 
       FROM reviews r 
       JOIN users u ON r.user_id = u.id 
       WHERE r.book_id = ? 
       ORDER BY r.created_at DESC`,
      [req.params.id]
    );
    // Increment view count
    await db.execute(
      'UPDATE books SET views_count = views_count + 1 WHERE id = ?',
      [req.params.id]
    );
    
    res.json({
      book: books[0],
      reviews
    });
    
  } catch (error) {
    res.status(500).json({ message: 'خطأ في الخادم' });
  }
});

// Create book (admin only)
router.post('/', authMiddleware, upload.fields([
  { name: 'cover_image', maxCount: 1 },
  { name: 'pdf_file', maxCount: 1 },
  { name: 'epub_file', maxCount: 1 }
]), async (req, res) => {
  try {
    // Check if user is admin
    if (!req.user.is_admin) {
      return res.status(403).json({ message: 'غير مصرح لك' });
    }
    
    const {
      title_ar,
      title_en,
      author_ar,
      author_en,
      description,
      category_id,
      publication_year,
      pages,
      language,
      is_free,
      price
    } = req.body;
    
    const files = req.files;

    const [result] = await db.execute(
      `INSERT INTO books (
        title_ar, title_en, author_ar, author_en, description,
        cover_image, pdf_file, epub_file, category_id, uploader_id,
        publication_year, pages, language, is_free, price
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title_ar,
        title_en || null,
        author_ar,
        author_en || null,
        description,
        files.cover_image ? files.cover_image[0].path : null,
        files.pdf_file ? files.pdf_file[0].path : null,
        files.epub_file ? files.epub_file[0].path : null,
        category_id,
        req.user.userId,
        publication_year,
        pages,
        language || 'العربية',
        is_free === 'false' ? false : true,
        price || 0
      ]
    );
    
    res.status(201).json({
      message: 'تم إضافة الكتاب بنجاح',
      bookId: result.insertId
    });
    
  } catch (error) {
    res.status(500).json({ message: 'خطأ في الخادم' });
  }
  });

// Update book
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const [books] = await db.execute(
      'SELECT * FROM books WHERE id = ?',
      [req.params.id]
    );
    
    if (books.length === 0) {
      return res.status(404).json({ message: 'الكتاب غير موجود' });
    }
    
    const book = books[0];

     // Check permission (admin or uploader)
    if (!req.user.is_admin && book.uploader_id !== req.user.userId) {
      return res.status(403).json({ message: 'غير مصرح لك' });
    }
    
    const {
      title_ar,
      title_en,
      author_ar,
      author_en,
      description,
      category_id,
      publication_year,
      pages,
      language,
      is_free,
      price
       } = req.body;

        await db.execute(
      `UPDATE books SET
        title_ar = ?,
        title_en = ?,
        author_ar = ?,
        author_en = ?,
        description = ?,
        category_id = ?,
        publication_year = ?,
        pages = ?,
        language = ?,
        is_free = ?,
        price = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
      [
        title_ar,
        title_en || null,
        author_ar,
        author_en || null,
        description,
        category_id,
        publication_year,
        pages,
        language || 'العربية',
        is_free === 'false' ? false : true,
        price || 0,
        req.params.id
      ]
    );
    
    res.json({ message: 'تم تحديث الكتاب بنجاح' })
      } catch (error) {
    res.status(500).json({ message: 'خطأ في الخادم' });
  }
});

// Delete book
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const [books] = await db.execute(
      'SELECT * FROM books WHERE id = ?',
      [req.params.id]
    );
    
    if (books.length === 0) {
      return res.status(404).json({ message: 'الكتاب غير موجود' });
    }
    
    // Check if user is admin
    if (!req.user.is_admin) {
      return res.status(403).json({ message: 'غير مصرح لك' });
    }
    
    await db.execute('DELETE FROM books WHERE id = ?', [req.params.id]);
    
    res.json({ message: 'تم حذف الكتاب بنجاح' });
    
  } catch (error) {
    res.status(500).json({ message: 'خطأ في الخادم' });
  }
});

// Add to favorites
router.post('/:id/favorite', authMiddleware, async (req, res) => {
  try {
    await db.execute(
      'INSERT IGNORE INTO favorites (user_id, book_id) VALUES (?, ?)',
      [req.user.userId, req.params.id]
    );
    
    res.json({ message: 'تمت الإضافة إلى المفضلة' });
    
  } catch (error) {
    res.status(500).json({ message: 'خطأ في الخادم' });
  }
});

// Add review
router.post('/:id/review', authMiddleware, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    
    await db.execute(
      `INSERT INTO reviews (user_id, book_id, rating, comment)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = ?, comment = ?, created_at = CURRENT_TIMESTAMP`,
      [req.user.userId, req.params.id, rating, comment, rating, comment]
    );
    
    res.json({ message: 'تم إضافة التقييم بنجاح' });
    
  } catch (error) {
    res.status(500).json({ message: 'خطأ في الخادم' });
  }
});

module.exports = router;
const express = require('express');
const { body, validationResult } = require('express-validator');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const db = require('../config/database');

const router = express.Router();

// Get all categories
router.get('/', async (req, res) => {
  try {
    const [categories] = await db.execute(
      `SELECT c.*, 
        (SELECT COUNT(*) FROM books WHERE category_id = c.id) as books_count,
        (SELECT name_ar FROM categories WHERE id = c.parent_id) as parent_name
      FROM categories c
      ORDER BY c.name_ar`
    );

    res.json({
      success: true,
      categories
    });
    
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ success: false, message: 'خطأ في جلب التصنيفات' });
  }
});

// Get category with books
router.get('/:slug', async (req, res) => {
  try {
    const slug = req.params.slug;
     const [categories] = await db.execute(
      'SELECT * FROM categories WHERE slug = ?',
      [slug]
    );
    
    if (categories.length === 0) {
      return res.status(404).json({ success: false, message: 'التصنيف غير موجود' });
    }
    
    const category = categories[0];
    
    // Get books in this category
    const [books] = await db.execute(
      `SELECT b.*, 
        COUNT(DISTINCT r.id) as reviews_count,
        COALESCE(AVG(r.rating), 0) as average_rating
      FROM books b
       LEFT JOIN reviews r ON b.id = r.book_id
      WHERE b.category_id = ?
      GROUP BY b.id
      ORDER BY b.created_at DESC
      LIMIT 20`,
      [category.id]
    );
    
    // Get subcategories
    const [subcategories] = await db.execute(
      'SELECT * FROM categories WHERE parent_id = ?',
      [category.id]
    );
    
    res.json({
         success: true,
      category,
      books,
      subcategories
    });
    
  } catch (error) {
    console.error('Get category error:', error);
    res.status(500).json({ success: false, message: 'خطأ في جلب بيانات التصنيف' });
  }
});

// Create category (Admin only)
router.post('/', 
    authMiddleware, 
  adminMiddleware,
  [
    body('name_ar').notEmpty().withMessage('اسم التصنيف بالعربية مطلوب'),
    body('slug').notEmpty().withMessage('الرابط المختصر مطلوب'),
    body('description').optional()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

       const { name_ar, name_en, slug, description, parent_id } = req.body;
      
      // Check if slug exists
      const [existing] = await db.execute(
        'SELECT id FROM categories WHERE slug = ?',
        [slug]
      );
      
      if (existing.length > 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'الرابط المختصر موجود بالفعل' 
        });
      }

       const [result] = await db.execute(
        'INSERT INTO categories (name_ar, name_en, slug, description, parent_id) VALUES (?, ?, ?, ?, ?)',
        [name_ar, name_en || null, slug, description || null, parent_id || null]
      );
      
      res.status(201).json({
        success: true,
        message: 'تم إضافة التصنيف بنجاح',
        categoryId: result.insertId
      });
      
    } catch (error) {
      console.error('Create category error:', error);
      res.status(500).json({ success: false, message: 'خطأ في إضافة التصنيف' });
    }
  }
  );

// Update category
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const categoryId = req.params.id;
    const { name_ar, name_en, slug, description, parent_id } = req.body;
    
    // Check if category exists
    const [categories] = await db.execute(
      'SELECT * FROM categories WHERE id = ?',
      [categoryId]
    );
    
    if (categories.length === 0) {
      return res.status(404).json({ success: false, message: 'التصنيف غير موجود' });
      }
    
    // Check if new slug exists (excluding current category)
    if (slug) {
      const [existing] = await db.execute(
        'SELECT id FROM categories WHERE slug = ? AND id != ?',
        [slug, categoryId]
      );
      
      if (existing.length > 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'الرابط المختصر موجود بالفعل' 
        });
      }
    }
     const updateFields = [];
    const updateValues = [];
    
    if (name_ar) {
      updateFields.push('name_ar = ?');
      updateValues.push(name_ar);
    }
    
    if (name_en !== undefined) {
      updateFields.push('name_en = ?');
      updateValues.push(name_en || null);
    }
    
    if (slug) {
      updateFields.push('slug = ?');
      updateValues.push(slug);
      }
    
    if (description !== undefined) {
      updateFields.push('description = ?');
      updateValues.push(description || null);
    }
    
    if (parent_id !== undefined) {
      updateFields.push('parent_id = ?');
      updateValues.push(parent_id || null);
    }
    
    if (updateFields.length === 0) {
      return res.json({ success: true, message: 'لم يتم تغيير أي بيانات' });
    }

     updateValues.push(categoryId);
    
    const query = `UPDATE categories SET ${updateFields.join(', ')} WHERE id = ?`;
    
    await db.execute(query, updateValues);
    
    res.json({
      success: true,
      message: 'تم تحديث التصنيف بنجاح'
    });
    
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ success: false, message: 'خطأ في تحديث التصنيف' });
  }
});

// Delete category
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const categoryId = req.params.id;
    
    // Check if category exists
    const [categories] = await db.execute(
      'SELECT * FROM categories WHERE id = ?',
      [categoryId]
    );
    
    if (categories.length === 0) {
      return res.status(404).json({ success: false, message: 'التصنيف غير موجود' });
    }
    
    // Check if category has books
    const [books] = await db.execute(
      'SELECT COUNT(*) as count FROM books WHERE category_id = ?',
      [categoryId]
    );
    
    if (books[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'لا يمكن حذف التصنيف لأنه يحتوي على كتب'
      });
    }
    
    // Check if category has subcategories
    const [subcategories] = await db.execute(
      'SELECT COUNT(*) as count FROM categories WHERE parent_id = ?',
      [categoryId]
    );

    if (subcategories[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: 'لا يمكن حذف التصنيف لأنه يحتوي على تصنيفات فرعية'
      });
    }
    
    await db.execute('DELETE FROM categories WHERE id = ?', [categoryId]);
    
    res.json({
      success: true,
      message: 'تم حذف التصنيف بنجاح'
    });

     } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ success: false, message: 'خطأ في حذف التصنيف' });
  }
});

module.exports = router;

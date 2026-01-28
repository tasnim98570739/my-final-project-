import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import BookCard from '../components/BookCard';
import { FaBook, FaUsers, FaStar, FaFire, FaArrowLeft, FaArrowRight } from 'react-icons/fa';
import { bookAPI } from '../services/api';
import toast from 'react-hot-toast';

const Home = () => {
  const [featuredBooks, setFeaturedBooks] = useState([]);
  const [popularBooks, setPopularBooks] = useState([]);
  const [newBooks, setNewBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHomeData();
  }, []);

  const fetchHomeData = async () => {
    try {
      setLoading(true);
      
      // Fetch featured books
      const featuredResponse = await bookAPI.getBooks(1, 8, { featured: true });
      if (featuredResponse.data.success) {
        setFeaturedBooks(featuredResponse.data.books);
      }
      
      // Fetch popular books
      const popularResponse = await bookAPI.getBooks(1, 8, { sort: 'popular' });
      if (popularResponse.data.success) {
        setPopularBooks(popularResponse.data.books);
      }
      
      // Fetch new books
      const newResponse = await bookAPI.getBooks(1, 8, { sort: 'newest' });
      if (newResponse.data.success) {
        setNewBooks(newResponse.data.books);
      }
      
      // Fetch categories
      // This would be from a categories API
      
    } catch (error) {
      toast.error('حدث خطأ في تحميل البيانات');
    } finally {
      setLoading(false);
    }
  };

  const stats = [
    { icon: <FaBook />, label: 'إجمالي الكتب', value: '1,234' },
    { icon: <FaUsers />, label: 'المستخدمين النشطين', value: '5,678' },
    { icon: <FaStar />, label: 'التقييمات', value: '4.8' },
    { icon: <FaFire />, label: 'القراء اليوم', value: '890' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary-600 to-primary-800 text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">
            مكتبة الروايات العربية الشاملة
          </h1>
          <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
            اكتشف آلاف الروايات العربية من مختلف التصنيفات والكتاب. اقرأ، حمل، واستمتع بأفضل المحتوى العربي.
          </p>
          <div className="flex flex-col md:flex-row gap-4 justify-center">
            <Link
              to="/books"
              className="px-8 py-3 bg-white text-primary-600 rounded-lg font-bold hover:bg-gray-100 transition-colors text-lg"
            >
              تصفح المكتبة
            </Link>
            <Link
              to="/register"
              className="px-8 py-3 bg-transparent border-2 border-white rounded-lg font-bold hover:bg-white/10 transition-colors text-lg"
            >
              انضم إلينا مجاناً
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <div key={index} className="bg-gray-50 rounded-lg p-6 text-center">
                <div className="text-3xl text-primary-600 mb-2 flex justify-center">
                  {stat.icon}
                </div>
                <div className="text-2xl font-bold text-gray-800 mb-1">
                  {stat.value}
                </div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Books */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-gray-800">
              <FaStar className="inline ml-2 text-yellow-500" />
              الكتب المميزة
            </h2>
            <Link
              to="/books?featured=true"
              className="text-primary-600 hover:text-primary-700 flex items-center"
            >
              عرض الكل
              <FaArrowLeft className="mr-2" />
            </Link>
          </div>
          
          {featuredBooks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {featuredBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500">لا توجد كتب مميزة حالياً</p>
            </div>
          )}
        </div>
      </section>

      {/* Popular Books */}
      <section className="py-12 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-gray-800">
              <FaFire className="inline ml-2 text-red-500" />
              الأكثر شيوعاً
            </h2>
            <Link
              to="/books?sort=popular"
              className="text-primary-600 hover:text-primary-700 flex items-center"
            >
              عرض الكل
              <FaArrowLeft className="mr-2" />
            </Link>
          </div>
          
          {popularBooks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {popularBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500">لا توجد كتب شائعة حالياً</p>
            </div>
          )}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-gray-800">
              <FaBook className="inline ml-2 text-primary-600" />
              الوافدون الجدد
            </h2>
            <Link
              to="/books"
              className="text-primary-600 hover:text-primary-700 flex items-center"
            >
              عرض الكل
              <FaArrowLeft className="mr-2" />
            </Link>
          </div>
          
          {newBooks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {newBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500">لا توجد كتب جديدة حالياً</p>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-primary-700 to-primary-900 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-6">
            ابدأ رحلة القراءة اليوم
          </h2>
          <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
            انضم إلى آلاف القراء واستمتع بأفضل الروايات العربية في مكان واحد
          </p>
          <Link
            to="/register"
            className="inline-block px-10 py-4 bg-white text-primary-600 rounded-lg font-bold hover:bg-gray-100 transition-colors text-lg"
          >
            سجل مجاناً الآن
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
import React from 'react';
import { Link } from 'react-router-dom';
import { FaEye, FaDownload, FaStar, FaHeart } from 'react-icons/fa';

const BookCard = ({ book }) => {
  const getRatingColor = (rating) => {
    if (rating >= 4) return 'text-green-600';
    if (rating >= 3) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="bg-white rounded-lg shadow-card overflow-hidden hover:shadow-card-hover transition-shadow duration-300 fade-in">
      <Link to={`/books/${book.id}`}>
        {/* Book Cover */}
        <div className="relative h-64 overflow-hidden bg-gray-100">
          {book.cover_image ? (
            <img
              src={`http://localhost:5000/${book.cover_image}`}
              alt={book.title_ar}
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-100 to-primary-200">
              <span className="text-4xl text-primary-600 font-bold">
                {book.title_ar?.charAt(0) || 'ك'}
              </span>
            </div>
          )}
          
          {/* Featured Badge */}
          {book.is_featured && (
            <div className="absolute top-2 left-2 bg-yellow-500 text-white px-2 py-1 rounded text-xs font-bold">
              مميز
            </div>
          )}
          
          {/* Free/Premium Badge */}
          <div className={`absolute top-2 right-2 px-2 py-1 rounded text-xs font-bold ${
            book.is_free ? 'bg-green-500 text-white' : 'bg-purple-500 text-white'
          }`}>
            {book.is_free ? 'مجاني' : 'مدفوع'}
          </div>
        </div>

        {/* Book Info */}
        <div className="p-4">
          <h3 className="text-lg font-bold text-gray-800 mb-2 line-clamp-1">
            {book.title_ar}
          </h3>
          
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">
            {book.author_ar}
          </p>
          
          {/* Category */}
          {book.category_name && (
            <div className="mb-3">
              <span className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">
                {book.category_name}
              </span>
            </div>
          )}
          
          {/* Stats */}
          <div className="flex items-center justify-between text-sm text-gray-500 border-t border-gray-100 pt-3">
            <div className="flex items-center space-x-2 space-x-reverse">
              <FaEye />
              <span>{book.views_count || 0}</span>
            </div>
            
            <div className="flex items-center space-x-2 space-x-reverse">
              <FaDownload />
              <span>{book.downloads_count || 0}</span>
            </div>
            
            <div className="flex items-center space-x-1 space-x-reverse">
              <FaStar className={getRatingColor(book.average_rating)} />
              <span className={getRatingColor(book.average_rating)}>
                {book.average_rating ? book.average_rating.toFixed(1) : '0.0'}
              </span>
            </div>
            
            <div className="flex items-center space-x-1 space-x-reverse">
              <FaHeart className="text-red-500" />
              <span>{book.favorites_count || 0}</span>
            </div>
          </div>
        </div>
      </Link>
    </div>
  );
};

export default BookCard;
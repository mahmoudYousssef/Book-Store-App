import React, { useEffect, useState } from 'react';
import { useCart } from '../auth/CartContext';
import { Link, useNavigate } from 'react-router-dom';
import imageUrl from '../utils/imageUrl';
import API_BASE from "../utils/apiBase";

function FeaturedProducts() {
  const [bookList, setBookList] = useState([]);
  const [message, setMessage] = useState("");
  const { addToCart } = useCart()
  const navigate = useNavigate()

useEffect(() => {
  fetch(`${API_BASE}/books/getBooks`)
    .then(res => res.json())
    .then(data => {
      const list = Array.isArray(data) ? data : data.books || data.data;
      setBookList(Array.isArray(list) ? list : []);
    })
    .catch(err => console.error("Error fetching books:", err));
}, []);



  const handleAdd= async(bookId)=>{
    const result = await addToCart(bookId)

    if (result?.requiresLogin) {
      navigate('/login')
      return
    }

    setMessage(result?.error || "Added To Cart Successfully")
  }



  const featuredBooks = bookList?.filter(book => book.isFeatured === true);

  return (
    <div className='mt-10'>
      <h3 className='my-6'>Featured Products</h3>
       {message && (
        <div className="mb-4 p-3 rounded bg-green-100 text-green-700 text-center">
          {message}
        </div>
      )}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6  '>
{featuredBooks?.slice(0, 6).map((book) => (

          <div key={book._id} className='flex flex-col items-center  p-4 rounded-lg'>
            <Link to={`/bookDetails/${book?._id}`}>
            <img className='w-full h-[450px] object-contain' src={imageUrl(book.coverImage)} alt={book.title} />

            <h6 className='text-center my-3 min-h-[3rem]'>{book.title}</h6>
            </Link>
            <span className='text-gray-400'>{book?.author}</span>
            <strong className='text-[#F86D72]'>{book?.price} $</strong>

            <div className='text-sm text-gray-500'>Stock: {book.stock}

            </div>
            <button
              onClick={() => handleAdd(book._id)}
              disabled={book.stock === 0}
              className=" mt-5 whitespace-nowrap w-44 disabled:bg-gray-400"
            >
              {book.stock === 0 ? "Out of stock" : "Add to Cart"}
            </button>
          </div>

        ))}
      </div>
    </div>
  );
}

export default FeaturedProducts;

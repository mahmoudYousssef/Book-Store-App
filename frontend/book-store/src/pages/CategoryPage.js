import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useCart } from '../auth/CartContext'
import imageUrl from '../utils/imageUrl'
import API_BASE from "../utils/apiBase";

function CategoryPage() {
  const { id } = useParams()
  const [books, setBooks] = useState([])
  const [name, setName] = useState("")
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState("")
  const { addToCart } = useCart()
  const navigate = useNavigate()

  useEffect(() => {
    setLoading(true)
    setMessage("")
    Promise.all([
      fetch(`${API_BASE}/books/getBooks?category=${id}`).then((res) => res.json()),
      fetch(`${API_BASE}/category/getCategories`).then((res) => res.json()),
    ])
      .then(([bookData, categories]) => {
        const list = Array.isArray(bookData) ? bookData : bookData.books || []
        setBooks(list)
        const current = (Array.isArray(categories) ? categories : []).find((c) => c._id === id)
        setName(current ? current.name : list[0]?.category?.name || "")
      })
      .catch((err) => console.error("Error fetching category:", err))
      .finally(() => setLoading(false))
  }, [id])

  const handleAdd = async (bookId) => {
    const result = await addToCart(bookId)

    if (result?.requiresLogin) {
      navigate('/login')
      return
    }

    setMessage(result?.error || "Added To Cart Successfully")
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center mt-44">
        <div className="w-10 h-10 border-4 border-[#F86D72] border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  return (
    <div className='mt-44 max-w-7xl mx-auto px-6 pb-16'>
      <h3 className='my-6'>{name || "Category"}</h3>

      {message && (
        <div className="mb-4 p-3 rounded bg-green-100 text-green-700 text-center">
          {message}
        </div>
      )}

      {books.length === 0 ? (
        <p className="text-gray-500">No books in this category yet.</p>
      ) : (
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
          {books.map((book) => (
            <div key={book._id} className='flex flex-col items-center p-4 rounded-lg'>
              <Link to={`/bookDetails/${book?._id}`}>
                <img className='w-full h-[380px] object-contain' src={imageUrl(book.coverImage)} alt={book.title} />
                <h6 className='text-center my-3 min-h-[3rem]'>{book.title}</h6>
              </Link>
              <span className='text-gray-400'>{book?.author}</span>
              <strong className='text-[#F86D72]'>{book?.price} $</strong>
              <div className='text-sm text-gray-500'>Stock: {book.stock}</div>
              <button
                onClick={() => handleAdd(book._id)}
                disabled={book.stock === 0}
                className="mt-5 whitespace-nowrap w-44 disabled:bg-gray-400"
              >
                {book.stock === 0 ? "Out of stock" : "Add to Cart"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default CategoryPage

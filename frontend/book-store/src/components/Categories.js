import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

function Categories() {
  const [categories, setCategories] = useState([])

  useEffect(() => {
    fetch("http://localhost:5000/category/getCategories")
      .then((res) => res.json())
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Error fetching categories:", err))
  }, [])

  if (categories.length === 0) return null

  return (
    <div className='mt-14'>
      <h3 className='my-6'>Browse By Category</h3>
      <div className='flex flex-wrap gap-4'>
        {categories.map((category) => (
          <Link key={category._id} to={`/category/${category._id}`}>
            <button className='whitespace-nowrap w-44'>{category.name}</button>
          </Link>
        ))}
      </div>
    </div>
  )
}

export default Categories

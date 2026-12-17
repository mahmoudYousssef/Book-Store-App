import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import imageUrl from "../../utils/imageUrl";
import API_BASE from "../../utils/apiBase";

function Allbooks() {
  const [bookList, setBookList] = useState([]);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { isAuthenticated, isAdmin, loading: authLoading } = useAuth();
  useEffect(() => {
    const fetchBooks = async () => {
      try {
        const res = await fetch(`${API_BASE}/admin/getBooks`, {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (res.status === 401 || res.status === 403) {
          setError("Not authorized");
          navigate("/", { replace: true });
          return;
        }

        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }

        const data = await res.json();
        setBookList(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Error fetching books:", error);
        setError(error.message);
        navigate("/", { replace: true });
      } finally {
        setLoading(false);
      }
    };
    // wait for the auth check before deciding, otherwise a refresh on /admin
    // bounces the admin back to the home page
    if (authLoading) return;

    if (isAuthenticated && isAdmin) {
      fetchBooks();
    } else {
      navigate("/", { replace: true });
    }
  }, [navigate, isAuthenticated, isAdmin, authLoading]);

  if (loading) {
    return <div>Loading...</div>;
  }
  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
    <div className="mt-10">
      <h3 className="my-6">All Books</h3>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 ">
        {bookList?.map((book) => (
          <a key={book?._id} href={`/admin/update-book/${book?._id}`}>
            <div className="flex flex-col gap-5 border border-gray-300 p-4 rounded-lg">
              <img
                alt={book?.title}
                className="h-64 w-full object-contain"
                src={imageUrl(book.coverImage)}
              />

              <h6 className="min-h-[2.5rem]">{book?.title}</h6>

              <span className="text-gray-400">{book?.author}</span>

              <strong className="text-[#F86D72]">{book?.price} $</strong>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

export default Allbooks;

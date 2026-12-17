import React from 'react'
import { useAuth } from '../auth/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingBasket } from 'lucide-react';
import { useCart } from '../auth/CartContext';

function Header() {


     const { user, logout, isAuthenticated, isAdmin } = useAuth();
       const {cart} = useCart()
   const navLinks = [
        { name: 'Home', path: '/' },
        { name: 'Products', path: '/' },
        { name: 'Contact', path: '/' },
        { name: 'About', path: '/' },
    ];

    const [isScrolled, setIsScrolled] = React.useState(false);
    const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const navigate = useNavigate()
    React.useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 10);
        };
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

        
    const handleLogout= async()=>{
     await logout();
        navigate('/');
    }
    const renderUserActions=()=>{
        if(!isAuthenticated){
        return(

             <div className="hidden md:flex items-center gap-4">
                    <svg className={`h-6 w-6 text-white transition-all duration-500 ${isScrolled ? "invert" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <button onClick={()=> navigate("/login")} className={`  ml-4  ${isScrolled ? "text-white bg-[#F86D72]" : "bg-[#F86D72] text-white"}`}>
                        Login
                    </button>

                     <button onClick={()=> navigate("/signup")} className={`  ml-4  ${isScrolled ? "text-white bg-[#F86D72]" : "bg-[#F86D72] text-white"}`}>
                        Signup
                    </button>
                </div>
        )
    }
    
    

        return(
            <div className='hidden md:flex items-center gap-4'>

        <span className={`text-sm ${isScrolled ? "text-gray-700" : "text-gray-700"}`}>
            Welcome, {user?.name}
          </span>

          {isAdmin ? (
            <button className='whitespace-nowrap w-44' onClick={()=> navigate("/admin")}>Manage Dashboard</button>
          ):(
            <>
            
            <div className='relative'>
                {cart?.totalItems > 0  && (
                    <div className='absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full px-2 py-0.5'>
                     {cart.totalItems}
                     </div>
                )}
            <Link to='/cart' aria-label='Cart'> <ShoppingBasket/> </Link>
            
            </div>
          
           <Heart/> 
            </>
          )}    

          <button  onClick={handleLogout}>Logout</button>    
            </div>
        )
   
    }
    return (
     
           
            <nav className={`fixed top-0 left-0 bg-white w-full flex items-center justify-between px-4 md:px-16 lg:px-24 xl:px-32 transition-all duration-500 z-50 ${isScrolled ? "bg-white/80 shadow-md text-gray-700 backdrop-blur-lg py-3 md:py-4" : "py-4 md:py-6"}`}>

                {/* Logo */}
                <Link to="/" className="flex items-center w-50 h-50 gap-2">
                    <img className=' h-32 object-contain' src='/logo.png' alt='Book Store' />
                </Link>

                {/* Desktop Nav */}
                <div className="hidden md:flex items-center gap-4 lg:gap-8">
                    {navLinks.map((link, i) => (
                        <a key={i} href={link.path} className={`group flex flex-col gap-0.5 ${isScrolled ? "text-gray-700" : "text-gray-700"}`}>
                            {link.name}
                            <div className={`${isScrolled ? "bg-gray-700" : "text-gray-700"} h-0.5 w-0 group-hover:w-full transition-all duration-300`} />
                        </a>
                    ))}
                  
                </div>

                {/* Desktop Right */}
                    
                     {renderUserActions()}

                {/* Mobile Menu Button */}
                <div className="flex items-center gap-3 md:hidden">
                    <button type="button" aria-label="Open navigation" aria-expanded={isMenuOpen} onClick={() => setIsMenuOpen(true)} className="w-auto bg-transparent p-2 text-gray-800 hover:bg-gray-100">
                        <svg aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <line x1="4" y1="6" x2="20" y2="6" />
                            <line x1="4" y1="12" x2="20" y2="12" />
                            <line x1="4" y1="18" x2="20" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* Mobile Menu */}
                <div aria-hidden={!isMenuOpen} inert={!isMenuOpen} className={`fixed top-0 left-0 w-full h-screen bg-white text-base flex flex-col md:hidden items-center justify-center gap-6 font-medium text-gray-800 transition-all duration-500 ${isMenuOpen ? "translate-x-0" : "-translate-x-full"}`}>
                    <button type="button" aria-label="Close navigation" className="absolute top-4 right-4 !bg-transparent !text-gray-800" onClick={() => setIsMenuOpen(false)}>
                        <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>

                    {navLinks.map((link, i) => (
                        <a key={i} href={link.path} onClick={() => setIsMenuOpen(false)}>
                            {link.name}
                        </a>
                    ))}

                   

                    {isAuthenticated && !isAdmin && (
                        <Link to="/cart" onClick={() => setIsMenuOpen(false)}>Cart ({cart?.totalItems || 0})</Link>
                    )}
                    {isAuthenticated && <button onClick={() => { setIsMenuOpen(false); handleLogout(); }}>Logout</button>}
                    {!isAuthenticated && <button onClick={() => { setIsMenuOpen(false); navigate("/login"); }}>
                        Signin
                    </button>}

                      {!isAuthenticated && <button onClick={() => { setIsMenuOpen(false); navigate("/signup"); }} className={`  ml-0 md:ml-4  ${isScrolled ? "text-white bg-[#F86D72]" : "bg-[#F86D72] text-white"}`}>
                        Signup
                    </button>}
                </div>
            </nav>
        
    );
}

export default Header
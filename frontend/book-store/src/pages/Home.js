import Hero from '../components/Hero'
import Highlights from '../components/Highlights'
import FeaturedProducts from '../components/FeaturedProducts'
import Categories from '../components/Categories'

function Home() {
  return (
    <div>
      <Hero/>

    <div className='p-8'> 
        <Highlights/>
        <Categories/>
        <FeaturedProducts/>
    </div> 
    </div>
  )
}

export default Home
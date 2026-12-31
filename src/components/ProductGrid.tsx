//src/components/ProductGrid.tsx
import { AccentText } from '@/components/AccentText';
import { ProductCard } from '@/components/ProductCard';
import { AnimatedSection } from '@/components/AnimatedSection';

interface Product {
  _id: string;
  name: string;
  price: number;
  images: string[];
  description: string;
  isOutOfStock: boolean;
  isFeatured: boolean;
}

interface ProductGridProps {
  products: Product[];
  title?: string;
  counter?: boolean;
}

export function ProductGrid({ products, title, counter = false }: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="py-12 text-center">
        <h2 className="text-2xl text-[#e3dcd4]">No products found</h2>
      </div>
    );
  }
  
  return (
    <AnimatedSection animation="fadeIn" className={counter ? "gj-counter-grid px-4" : "py-8 px-4"}>
      {title && (
        <div className="mb-10 text-center">
          <h2 className="gj-section-title mb-4">
            <AccentText text={title} />
          </h2>
        </div>
      )}
      
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6 md:gap-8">
          {products.map((product, index) => (
            <ProductCard key={product._id} {...product} priority={!title && index < 2} counter={counter} />
          ))}
        </div>
      </div>
    </AnimatedSection>
  );
}
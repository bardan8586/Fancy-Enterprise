import { useEffect, useState } from "react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import ProductGrid from "./ProductGrid";
import { useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchProductDetails,
  fetchSimilarProducts,
} from "../../redux/slices/productsSlice";
import { addToCart } from "../../redux/slices/cartSlice";
import { getDisplayImages, getFallbackByCategory, buildSrcSet, defaultSizes } from "../../utils/imageUtils";
import { ProductDetailsSkeleton, LoadingButton } from "../Common/LoadingStates";
import OptimizedImage from "../Common/OptimizedImage";

const ProductDetails = ({ productId }) => {
  const { id } = useParams();
  const { selectedProduct, similarProducts, loading, error } = useSelector(
    (state) => state.products
  );

  //get the user and guest id from the auth reducer
  const { user, guestId } = useSelector((state) => state.auth);
  const [mainImage, setMainImage] = useState(null);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isButtonDisabled, setIsButtonDisabled] = useState(false);

  const dispatch = useDispatch();

  const productFetchId = productId || id;

  useEffect(() => {
    if (productFetchId) {
      dispatch(fetchProductDetails(productFetchId));
      dispatch(fetchSimilarProducts({ id: productFetchId }));
    }
  }, [dispatch, productFetchId]);

  const displayImages = getDisplayImages(selectedProduct);

  useEffect(() => {
    if (displayImages?.length > 0) {
      setMainImage(displayImages[0].url);
    }
  }, [selectedProduct, displayImages]);

  const handleQuantityChange = (action) => {
    if (action == "plus") {
      setQuantity((prev) => prev + 1);
    }
    if (action == "minus" && quantity > 1) setQuantity((prev) => prev - 1);
  };

  const handleAddToCart = () => {
    if (!selectedSize || !selectedColor) {
      toast.error("Please select size and color before adding to cart", {
        duration: 2000,
      });
      return;
    }

    setIsButtonDisabled(true);

    //now instead of timeout, dispatch addToCart. To dispatch this, we need to make a cartSlice
    // that will create asyncThunk for API calls and along with helper function and cart state

    dispatch(
      addToCart({
        productId: productFetchId,
        quantity,
        size: selectedSize,
        color: selectedColor,
        guestId,
        userId: user?._id,
      })
    )
      .then((result) => {
        if (addToCart.fulfilled.match(result)) {
          toast.success("Product added to cart!", {
            duration: 1000,
          });
        } else {
          toast.error(result.payload?.message || "Could not add to cart");
        }
      })
      .finally(() => {
        setIsButtonDisabled(false);
      });

    // setTimeout(() => {
    //   toast.success("Prodcut Added to Cart", {
    //     duration: 2000,
    //   });
    //   setIsButtonDisabled(false);
    // }, 500);
  };

  if (loading) {
    return <ProductDetailsSkeleton />;
  }

  if (error) {
    return <p>Error: {error}</p>;
  }

  return (
    <div className="py-6">
      {selectedProduct && (
        <div className="max-w-6xl p-8 mx-auto bg-white rounded-lg">
          <div className="flex flex-col md:flex-row">
            {/* left thumbnails */}
            <div className="flex-col hidden mr-6 space-y-4 md:flex">
              {/* pass selectedProduct */}
              {displayImages.map((image, index) => (
                <motion.div
                  key={index}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`border rounded-lg cursor-pointer transition-all duration-200 ${
                    mainImage === image.url ? "border-black ring-2 ring-black/20" : "border-gray-300 hover:border-gray-400"
                  }`}
                  onClick={() => setMainImage(image.url)}
                >
                  <OptimizedImage
                    src={image.url}
                    alt={image.altText || `Thumbnail ${index}`}
                    className="object-cover w-20 h-20"
                    fallbackCategory={selectedProduct?.category}
                    fallbackGender={selectedProduct?.gender}
                    aspectRatio=""
                  />
                </motion.div>
              ))}
            </div>

            {/* Main Image */}
            <div className="md:w-1/2">
              <motion.div 
                className="mb-4 overflow-hidden rounded-2xl"
                whileHover={{ scale: 1.02 }}
                transition={{ duration: 0.3 }}
              >
                <OptimizedImage
                  src={mainImage}
                  alt="Main Product"
                  className="object-cover w-full h-auto"
                  fallbackCategory={selectedProduct?.category}
                  fallbackGender={selectedProduct?.gender}
                  priority={true}
                  aspectRatio="aspect-square"
                />
              </motion.div>
            </div>

            {/* Mobile Thumbnails */}
            <div className="flex mb-4 space-x-4 md:hidden overscroll-x-auto">
              {displayImages.map((image, index) => (
                <img
                  key={index}
                  src={image.url}
                  alt={image.altText || `Thumbnail ${index}`}
                  className={`object-cover w-20 h-20 border rounded-lg cursor-pointer ${
                    mainImage === image.url ? "border-black" : "border-gray-300"
                  }`}
                  onClick={() => setMainImage(image.url)}
                  onError={(e) => {
                    e.currentTarget.src = getFallbackByCategory(selectedProduct?.category, selectedProduct?.gender);
                  }}
                  loading="lazy"
                  decoding="async"
                  srcSet={buildSrcSet(image.url)}
                  sizes="80px"
                />
              ))}
            </div>

            {/* Right side */}
            <div className="md:w-1/2 md:ml-10">
              <h1 className="mb-2 text-2xl font-semibold md:text-3xl">
                {selectedProduct.name}
              </h1>
              {selectedProduct.discountPrice &&
              selectedProduct.discountPrice < selectedProduct.price ? (
                <>
                  <p className="mb-1 text-lg text-gray-600 line-through">
                    ${selectedProduct.price}
                  </p>
                  <p className="mb-2 text-xl text-gray-500">
                    ${selectedProduct.discountPrice}
                  </p>
                </>
              ) : (
                <p className="mb-2 text-xl text-gray-500">
                  ${selectedProduct.price}
                </p>
              )}
              <p className="mb-4 text-gray-600">
                {selectedProduct.description}
              </p>
              <div className="mb-4">
                <p className="text-gray-700">Color:</p>
                <div className="flex gap-2 mt-2">
                  {selectedProduct.colors.map((color, index) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`w-8 h-8 border rounded-full ${
                        selectedColor === color
                          ? "border-4 border-black"
                          : "border-gray-300"
                      }`}
                      style={{
                        backgroundColor: color,
                        filter: "brightness(0.5)",
                      }}
                    ></button>
                  ))}
                </div>
              </div>

              {/* container for sizes */}
              <div className="mb-4">
                <p className="text-gray-700">Size:</p>
                <div className="flex gap-2 mt-2">
                  {selectedProduct.sizes.map((size) => (
                    <button
                      key={size}
                      className={`px-4 py-2 border rounded ${
                        selectedSize === size ? "bg-black text-white" : ""
                      }`}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Container for quantity */}
              <div className="mb-6">
                <p className="text-gray-700">Quantity</p>
                <div className="flex items-center mt-2 space-x-4">
                  <button
                    className="px-2 py-1 text-lg bg-gray-200 rounded"
                    onClick={() => handleQuantityChange("minus")}
                  >
                    -
                  </button>
                  <span>{quantity}</span>
                  <button
                    className="px-2 py-1 text-lg bg-gray-200 rounded"
                    onClick={() => handleQuantityChange("plus")}
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Add to Cart Button */}
              <LoadingButton
                onClick={handleAddToCart}
                loading={isButtonDisabled}
                loadingText="Adding to Cart..."
                className="w-full px-6 py-4 mb-4 text-white bg-black rounded-xl hover:bg-gray-900 transition-all duration-200 font-semibold"
              >
                Add to Cart
              </LoadingButton>

              {/* Charactersistics section */}
              <div className="mt-10 text-gray-700">
                <h3 className="mb-4 text-xl font-bold">Characteristics</h3>
                <table className="w-full text-sm text-left text-gray-600">
                  <tbody>
                    <tr>
                      <td className="py-1">Brand</td>
                      <td className="py-1">{selectedProduct.brand}</td>
                    </tr>
                    <tr>
                      <td className="py-1">Material</td>
                      <td className="py-1">{selectedProduct.material}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* You may also like */}
          <div className="mt-20">
            <h2 className="mb-4 text-2xl font-medium text-center">
              You may also like
            </h2>
            {/* Make a separate component for product grid and pass it here */}
            <ProductGrid
              products={similarProducts}
              loading={loading}
              error={error}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetails;

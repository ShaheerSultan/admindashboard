// DOM Elements
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const logoutBtn = document.getElementById('logoutBtn');
const addProductForm = document.getElementById('addProductForm');
const productsContainer = document.getElementById('productsContainer');

// Flag to prevent unwanted redirects on cart page
const isCartPage = window.location.pathname.includes('cart.html');

// Auth State Listener
auth.onAuthStateChanged(user => {
  if (user) {
    // User is signed in
    console.log('User logged in:', user.email);
    
    // Don't redirect if on cart page
    if (!isCartPage) {
      // Check user role and redirect accordingly
      checkUserRole(user.uid);
    } else {
      // If on cart page, just render the cart
      renderCartPage();
      updateCartCount();
    }
  } else {
    // User is signed out
    console.log('User signed out');
    
    // If not on index page or cart page, redirect to login
    if (!window.location.pathname.includes('index.html') && !isCartPage) {
      window.location.href = 'index.html';
    }
    
    // If on cart page, still show cart (with localStorage fallback)
    if (isCartPage) {
      renderCartPage();
      updateCartCount();
    }
  }
});

// Check User Role and Redirect
async function checkUserRole(uid) {
  try {
    const userDoc = await db.collection('users').doc(uid).get();
    
    if (userDoc.exists) {
      const userData = userDoc.data();
      const currentPage = window.location.pathname;
      
      if (userData.role === 'admin' && !currentPage.includes('admin.html')) {
        window.location.href = 'admin.html';
      } else if (userData.role === 'user' && !currentPage.includes('user.html')) {
        window.location.href = 'user.html';
      }
      
      // Load products based on role
      if (currentPage.includes('admin.html') || currentPage.includes('user.html')) {
        loadProducts(userData.role);
      }
    } else {
      console.log('No user data found');
      auth.signOut();
    }
  } catch (error) {
    console.error('Error checking user role:', error);
  }
}

// Login Function
if (loginForm) {
  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errorElement = document.getElementById('loginError');
    
    // Show loading state
    errorElement.textContent = 'Logging in...';
    errorElement.style.color = '#4285f4';
    
    auth.signInWithEmailAndPassword(email, password)
      .then(cred => {
        // Clear form
        loginForm.reset();
        errorElement.textContent = '';
      })
      .catch(err => {
        errorElement.style.color = '#d32f2f';
        errorElement.textContent = err.message;
      });
  });
}

// Signup Function
if (signupForm) {
  signupForm.addEventListener('submit', e => {
    e.preventDefault();
    
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const role = document.getElementById('signupRole').value;
    const errorElement = document.getElementById('signupError');
    
    // Show loading state
    errorElement.textContent = 'Creating account...';
    errorElement.style.color = '#4285f4';
    
    auth.createUserWithEmailAndPassword(email, password)
      .then(cred => {
        // Add user to Firestore with role
        return db.collection('users').doc(cred.user.uid).set({
          email: email,
          role: role,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      })
      .then(() => {
        // Clear form
        signupForm.reset();
        errorElement.textContent = '';
      })
      .catch(err => {
        errorElement.style.color = '#d32f2f';
        errorElement.textContent = err.message;
      });
  });
}

// Logout Function
if (logoutBtn) {
  logoutBtn.addEventListener('click', () => {
    auth.signOut()
      .then(() => {
        window.location.href = 'index.html';
      })
      .catch(err => {
        console.error('Error signing out:', err);
      });
  });
}

// Add Product Function (Admin Only)
if (addProductForm) {
  addProductForm.addEventListener('submit', e => {
    e.preventDefault();
    
    const name = document.getElementById('productName').value;
    const price = document.getElementById('productPrice').value;
    const description = document.getElementById('productDescription').value;
    const errorElement = document.getElementById('productError');
    
    // Show loading state
    errorElement.textContent = 'Adding product...';
    errorElement.style.color = '#4285f4';
    
    const imageUrl = document.getElementById('productImageUrl') ? document.getElementById('productImageUrl').value.trim() : '';
    db.collection('products').add({
      name: name,
      price: parseFloat(price),
      description: description,
      imageURL: imageUrl || null,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    })
    .then(() => {
      // Clear form
      addProductForm.reset();
      errorElement.textContent = 'Product added successfully!';
      setTimeout(() => {
        errorElement.textContent = '';
      }, 2000);
    })
    .catch(err => {
      errorElement.style.color = '#d32f2f';
      errorElement.textContent = err.message;
    });
  });
}

// Load Products Function
function loadProducts(userRole) {
  if (!productsContainer) return;
  
  // Show loading state
  productsContainer.innerHTML = '<p class="loading">Loading products...</p>';
  
  // Real-time listener for products
  db.collection('products').orderBy('createdAt', 'desc').onSnapshot(snapshot => {
    if (snapshot.empty) {
      productsContainer.innerHTML = '<p class="loading">No products found</p>';
      return;
    }
    
    let html = '';
    snapshot.forEach(doc => {
      const product = doc.data();
      html += `
        <div class="product-card" data-id="${doc.id}">
          <h3>${product.name}</h3>
          <p><strong>Price:</strong> $${product.price.toFixed(2)}</p>
          <p>${product.description}</p>
          ${product.imageURL ? `<img src="${product.imageURL}" alt="${product.name}" class="product-image">` : ''}
          ${userRole !== 'admin' ? `<button class="add-cart" onclick="addToCart('${doc.id}')">Add to Cart</button>` : ''}
          ${userRole === 'admin' ? `
            <div class="product-actions">
              <button onclick="editProduct('${doc.id}')">Edit</button>
              <button onclick="deleteProduct('${doc.id}')">Delete</button>
            </div>
          ` : ''}
        </div>
      `;
    });
    
    productsContainer.innerHTML = html;
  }, error => {
    console.error('Error loading products:', error);
    productsContainer.innerHTML = `<p class="error-message">Error loading products: ${error.message}</p>`;
  });
}

// Edit Product Function (Admin Only)
function editProduct(productId) {
  const newName = prompt('Enter new product name:');
  if (!newName) return;
  
  const newPrice = prompt('Enter new price:');
  if (!newPrice) return;
  
  const newDescription = prompt('Enter new description:');
  
  db.collection('products').doc(productId).update({
    name: newName,
    price: parseFloat(newPrice),
    description: newDescription
  })
  .then(() => {
    console.log('Product updated successfully');
  })
  .catch(err => {
    console.error('Error updating product:', err);
    alert('Error updating product: ' + err.message);
  });
}

// Delete Product Function (Admin Only)
function deleteProduct(productId) {
  if (confirm('Are you sure you want to delete this product?')) {
    db.collection('products').doc(productId).delete()
      .then(() => {
        console.log('Product deleted successfully');
      })
      .catch(err => {
        console.error('Error deleting product:', err);
        alert('Error deleting product: ' + err.message);
      });
  }
}

// Initialize functions based on page
document.addEventListener('DOMContentLoaded', () => {
  // Update cart count and render cart page on initial load
  updateCartCount();
  
  if (isCartPage) {
    // Wait a moment for auth to initialize before rendering cart
    setTimeout(() => {
      renderCartPage();
    }, 500);
  }
});

// -------- Cart functionality (Firestore-per-user, fallback to localStorage) --------
function _localGetCart() {
  try { 
    const raw = localStorage.getItem('cart'); 
    return raw ? JSON.parse(raw) : []; 
  } catch (e) { 
    console.error(e); 
    return []; 
  }
}

function _localSaveCart(cart) { 
  localStorage.setItem('cart', JSON.stringify(cart)); 
}

async function getCart() {
  const user = auth.currentUser;
  if (user) {
    try {
      // fetch from Firestore
      const doc = await db.collection('carts').doc(user.uid).get();
      if (doc.exists) {
        return doc.data().items || [];
      } else {
        return [];
      }
    } catch (error) {
      console.error('Error fetching cart from Firestore:', error);
      return [];
    }
  } else {
    return _localGetCart();
  }
}

async function saveCart(cart) {
  const user = auth.currentUser;
  if (user) {
    try {
      // save to Firestore (overwrite items)
      await db.collection('carts').doc(user.uid).set({
        items: cart,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
      updateCartCount();
    } catch (error) {
      console.error('Error saving cart to Firestore:', error);
      // Fallback to localStorage
      _localSaveCart(cart);
      updateCartCount();
    }
  } else {
    _localSaveCart(cart);
    updateCartCount();
  }
}

async function updateCartCount() {
  const user = auth.currentUser;
  let count = 0;
  
  if (user) {
    try {
      const doc = await db.collection('carts').doc(user.uid).get();
      if (doc.exists) {
        const items = doc.data().items || [];
        count = items.reduce((s, it) => s + (it.qty || 0), 0);
      }
    } catch (e) { 
      console.error('Error getting cart count:', e);
      // Fallback to localStorage
      const cart = _localGetCart();
      count = cart.reduce((s, it) => s + (it.qty || 0), 0);
    }
  } else {
    const cart = _localGetCart();
    count = cart.reduce((s, it) => s + (it.qty || 0), 0);
  }
  
  const el = document.getElementById('cartCount');
  if (el) el.textContent = count;
}

// Adds product to cart by fetching the product from Firestore by ID and saving per-user cart
async function addToCart(productId) {
  try {
    const prodDoc = await db.collection('products').doc(productId).get();
    if (!prodDoc.exists) { 
      alert('Product not found'); 
      return; 
    }
    
    const p = prodDoc.data();
    const user = auth.currentUser;
    
    if (!user) {
      // fallback: ask user to login, but still allow local add
      if (!confirm('You are not logged in. Add to local cart only? (Login to sync across devices)')) return;
    }

    // fetch current cart (from Firestore if logged in, otherwise local)
    let cart = await getCart();
    const idx = cart.findIndex(it => it.id === productId);
    
    if (idx > -1) {
      cart[idx].qty = (cart[idx].qty || 1) + 1;
    } else {
      cart.push({
        id: productId,
        name: p.name || 'Unnamed',
        price: p.price || 0,
        description: p.description || '',
        imageURL: p.imageURL || null,
        qty: 1
      });
    }
    
    await saveCart(cart);
    alert(p.name + ' added to cart');
  } catch (err) {
    console.error('Error adding to cart', err);
    alert('Error adding to cart: ' + err.message);
  }
}

// Render cart on cart.html (if present)
async function renderCartPage() {
  const cartContainer = document.getElementById('cartContainer');
  if (!cartContainer) return;
  
  try {
    const cart = await getCart();
    
    if (cart.length === 0) {
      cartContainer.innerHTML = '<div class="empty-cart"><p>Your cart is empty.</p><a href="user.html" class="continue-shopping">Continue Shopping</a></div>';
      updateCartCount();
      return;
    }
    
    let html = '<div class="cart-content"><table class="cart-table"><thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Total</th><th>Action</th></tr></thead><tbody>';
    let grand = 0;
    
    cart.forEach((it, i) => {
      const total = (it.price || 0) * (it.qty || 1);
      grand += total;
      html += `
        <tr data-id="${it.id}">
          <td class="product-info">
            ${it.imageURL ? `<img src="${it.imageURL}" alt="${it.name}" class="cart-product-image">` : ''}
            <div class="product-details">
              <h4>${it.name}</h4>
              <p>${it.description}</p>
            </div>
          </td>
          <td class="price">$${(it.price || 0).toFixed(2)}</td>
          <td class="quantity">
            <button class="qty-btn" onclick="changeQty('${it.id}', -1)">-</button>
            <span class="qty-display">${it.qty || 1}</span>
            <button class="qty-btn" onclick="changeQty('${it.id}', 1)">+</button>
          </td>
          <td class="total">$${total.toFixed(2)}</td>
          <td class="action">
            <button class="remove-btn" onclick="removeFromCart('${it.id}')">Remove</button>
          </td>
        </tr>
      `;
    });
    
    html += `</tbody></table>
      <div class="cart-summary">
        <p class="cart-grand">Grand Total: $${grand.toFixed(2)}</p>
        <div class="cart-actions">
          <a href="user.html" class="continue-shopping">Continue Shopping</a>
          <button class="checkout-btn" onclick="checkout()">Checkout</button>
        </div>
      </div></div>`;
    
    cartContainer.innerHTML = html;
    updateCartCount();
  } catch (error) {
    console.error('Error rendering cart:', error);
    cartContainer.innerHTML = '<div class="error-cart"><p>Error loading cart. Please try again.</p></div>';
  }
}

async function changeQty(productId, delta) {
  try {
    let cart = await getCart();
    const idx = cart.findIndex(it => it.id === productId);
    if (idx === -1) return;
    
    cart[idx].qty = Math.max(1, (cart[idx].qty || 1) + delta);
    await saveCart(cart);
    renderCartPage();
  } catch (error) {
    console.error('Error changing quantity:', error);
  }
}

async function removeFromCart(productId) {
  try {
    let cart = await getCart();
    cart = cart.filter(it => it.id !== productId);
    await saveCart(cart);
    renderCartPage();
  } catch (error) {
    console.error('Error removing from cart:', error);
  }
}

async function checkout() {
  if (!confirm('Proceed to checkout? This will clear the cart.')) return;
  
  try {
    const user = auth.currentUser;
    if (user) {
      // For demo, clear cart document
      await db.collection('carts').doc(user.uid).delete();
    } else {
      localStorage.removeItem('cart');
    }
    
    updateCartCount();
    renderCartPage();
    alert('Checkout complete (demo).');
  } catch (error) {
    console.error('Error during checkout:', error);
    alert('Error during checkout. Please try again.');
  }
}

// Listen for auth changes to update cart count and handle page-specific logic
auth.onAuthStateChanged((user) => {
  setTimeout(() => {
    updateCartCount();
    
    // Only re-render cart if we're on the cart page
    if (isCartPage) {
      renderCartPage();
    }
  }, 100);
});
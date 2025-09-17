document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  const googleLogin = document.getElementById('googleLogin');
  const xLogin = document.getElementById('xLogin');
  const redditLogin = document.getElementById('redditLogin');
  const facebookLogin = document.getElementById('facebookLogin');

  // Handle menu toggle for mobile
  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('active');
  });

  // Handle login form submission
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    if (!email || !password) {
      alert('Please fill in all fields.');
      return;
    }

    // Placeholder for authentication logic (e.g., API call)
    console.log('Login attempt:', { email, password });
    alert('Login functionality is a placeholder. Check console for details.');
    loginForm.reset();
  });

  // Handle social login placeholders
  googleLogin.addEventListener('click', () => {
    console.log('Google login attempt');
    alert('Google login is a placeholder. Check console for details.');
  });

  xLogin.addEventListener('click', () => {
    console.log('X.com login attempt');
    alert('X.com login is a placeholder. Check console for details.');
  });

  redditLogin.addEventListener('click', () => {
    console.log('Reddit login attempt');
    alert('Reddit login is a placeholder. Check console for details.');
  });

  facebookLogin.addEventListener('click', () => {
    console.log('Facebook login attempt');
    alert('Facebook login is a placeholder. Check console for details.');
  });
});
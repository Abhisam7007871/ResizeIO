document.addEventListener('DOMContentLoaded', () => {
  const signupForm = document.getElementById('signupForm');
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  const googleSignup = document.getElementById('googleSignup');
  const xSignup = document.getElementById('xSignup');
  const redditSignup = document.getElementById('redditSignup');
  const facebookSignup = document.getElementById('facebookSignup');

  // Handle menu toggle for mobile
  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('active');
  });

  // Handle signup form submission
  signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    if (!name || !email || !password) {
      alert('Please fill in all fields.');
      return;
    }

    // Placeholder for registration logic (e.g., API call)
    console.log('Signup attempt:', { name, email, password });
    alert('Signup functionality is a placeholder. Check console for details.');
    signupForm.reset();
  });

  // Handle social signup placeholders
  googleSignup.addEventListener('click', () => {
    console.log('Google signup attempt');
    alert('Google signup is a placeholder. Check console for details.');
  });

  xSignup.addEventListener('click', () => {
    console.log('X.com signup attempt');
    alert('X.com signup is a placeholder. Check console for details.');
  });

  redditSignup.addEventListener('click', () => {
    console.log('Reddit signup attempt');
    alert('Reddit signup is a placeholder. Check console for details.');
  });

  facebookSignup.addEventListener('click', () => {
    console.log('Facebook signup attempt');
    alert('Facebook signup is a placeholder. Check console for details.');
  });
});
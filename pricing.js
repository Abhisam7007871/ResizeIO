document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  const selectButtons = document.querySelectorAll('.select-btn');

  // Handle menu toggle for mobile
  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('active');
  });

  // Handle plan selection
  selectButtons.forEach(button => {
    button.addEventListener('click', () => {
      const plan = button.getAttribute('data-plan');
      alert(`You selected the ${plan.charAt(0).toUpperCase() + plan.slice(1)} Plan! Please proceed to payment.`);
      // Placeholder for actual payment integration
      console.log(`Selected plan: ${plan}`);
    });
  });
});
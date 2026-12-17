function toCents(price) {
  return Math.round(price * 100);
}

function updateTotals(cart) {
  cart.totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  cart.totalAmount = cart.items.reduce((sum, item) => sum + toCents(item.price) * item.quantity, 0) / 100;
}

class CartError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = { CartError, toCents, updateTotals };

-- Prefer: cd backend && npm run seed
-- This file only inserts books if you already created users manually.

INSERT INTO books (title, author, isbn, total_quantity, available_quantity) VALUES
('The Great Gatsby', 'F. Scott Fitzgerald', '9780743273565', 5, 5),
('To Kill a Mockingbird', 'Harper Lee', '9780061120084', 3, 3),
('1984', 'George Orwell', '9780451524935', 4, 4),
('Pride and Prejudice', 'Jane Austen', '9780141439518', 2, 2)
ON CONFLICT (isbn) DO NOTHING;

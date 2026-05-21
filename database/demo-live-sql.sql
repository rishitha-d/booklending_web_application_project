-- Run these in pgAdmin while the web app is open to show live updates (no browser refresh)

-- 1) Increase copies of a book
UPDATE books
SET total_quantity = 10, available_quantity = 8
WHERE title = '1984';

-- 2) Add a new book
INSERT INTO books (title, author, isbn, total_quantity, available_quantity)
VALUES ('Database Live Demo', 'Your Name', 'DEMO-' || floor(random() * 100000)::text, 5, 5);

-- 3) Rename a book
UPDATE books SET title = 'The Great Gatsby (Special Edition)' WHERE isbn = '9780743273565';

-- 4) Extend a user's due date (use a real borrowing id from SELECT * FROM borrowings)
-- UPDATE borrowings SET due_date = CURRENT_DATE + 30 WHERE id = 1;

-- Verify triggers exist:
-- SELECT tgname FROM pg_trigger WHERE tgname LIKE '%notify%';

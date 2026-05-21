-- NOTIFY triggers: frontend updates without refresh when DB changes (API or direct SQL)

CREATE OR REPLACE FUNCTION notify_table_change()
RETURNS TRIGGER AS $$
DECLARE
    payload JSONB;
    channel TEXT;
BEGIN
    channel := TG_ARGV[0]::TEXT;

    IF TG_OP = 'DELETE' THEN
        payload := jsonb_build_object(
            'operation', TG_OP,
            'table', TG_TABLE_NAME,
            'old', row_to_json(OLD)
        );
    ELSE
        payload := jsonb_build_object(
            'operation', TG_OP,
            'table', TG_TABLE_NAME,
            'new', row_to_json(NEW),
            'old', CASE WHEN TG_OP = 'UPDATE' THEN row_to_json(OLD) ELSE NULL END
        );
    END IF;

    PERFORM pg_notify(channel, payload::TEXT);
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS books_notify ON books;
CREATE TRIGGER books_notify
    AFTER INSERT OR UPDATE OR DELETE ON books
    FOR EACH ROW EXECUTE PROCEDURE notify_table_change('books_changed');

DROP TRIGGER IF EXISTS borrowings_notify ON borrowings;
CREATE TRIGGER borrowings_notify
    AFTER INSERT OR UPDATE OR DELETE ON borrowings
    FOR EACH ROW EXECUTE PROCEDURE notify_table_change('borrowings_changed');

DROP TRIGGER IF EXISTS users_notify ON users;
CREATE TRIGGER users_notify
    AFTER INSERT OR UPDATE OR DELETE ON users
    FOR EACH ROW EXECUTE PROCEDURE notify_table_change('users_changed');

-- Auto-update books.updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS books_updated_at ON books;
CREATE TRIGGER books_updated_at
    BEFORE UPDATE ON books
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

-- Mark overdue borrowings
CREATE OR REPLACE FUNCTION sync_borrowing_overdue()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'active' AND NEW.due_date < CURRENT_DATE AND NEW.returned_at IS NULL THEN
        NEW.status := 'overdue';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS borrowing_overdue ON borrowings;
CREATE TRIGGER borrowing_overdue
    BEFORE INSERT OR UPDATE ON borrowings
    FOR EACH ROW EXECUTE PROCEDURE sync_borrowing_overdue();

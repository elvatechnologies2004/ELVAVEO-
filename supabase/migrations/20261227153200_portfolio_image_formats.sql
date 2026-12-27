DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM storage.buckets
        WHERE id = 'portfolio-media'
    ) THEN
        RAISE EXCEPTION 'Portfolio media bucket is missing; apply the portfolio management migration first.';
    END IF;

    UPDATE storage.buckets
    SET file_size_limit = 20971520,
        allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
    WHERE id = 'portfolio-media';
END;
$$;

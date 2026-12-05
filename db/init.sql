-- Виконується один раз при першому створенні тому з даними PostgreSQL.
CREATE TABLE IF NOT EXISTS inventory (
    -- ідентифікатор формує сервер: UUID не вгадується і не залежить від кількості записів
    id          uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    name        varchar(200) NOT NULL CHECK (length(btrim(name)) > 0),
    description text         NOT NULL DEFAULT '',
    -- ім'я файлу фото в директорії фото та його MIME-тип; обидва NULL, якщо фото немає
    photo_file  varchar(100) UNIQUE,
    photo_mime  varchar(50),
    created_at  timestamptz  NOT NULL DEFAULT now(),
    updated_at  timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT photo_both_or_none CHECK ((photo_file IS NULL) = (photo_mime IS NULL))
);

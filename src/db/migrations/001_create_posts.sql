CREATE TABLE posts (
    id           VARCHAR(21) PRIMARY KEY,
    title        TEXT        NOT NULL,
    content      TEXT        NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    approved_at  TIMESTAMPTZ NULL,
    rejected_at  TIMESTAMPTZ NULL,
    published_at TIMESTAMPTZ NULL
);

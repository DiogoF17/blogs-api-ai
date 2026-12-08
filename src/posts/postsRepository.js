const posts = [];

export function findAllPosts() {
    return posts;
}

export function savePost(post) {
    posts.push(post);
    return post;
}

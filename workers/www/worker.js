// www.mrscandrett.fun forwards to the same page on mrscandrett.fun.
export default {
  fetch(request) {
    const { pathname, search } = new URL(request.url);
    return new Response(null, { status: 301, headers: { Location: `https://mrscandrett.fun${pathname}${search}` } });
  },
};

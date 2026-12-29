/* Who may do what on a page of somebody else. Only lists, so a test can read them without starting anything. */
export type Role = 'owner' | 'admin' | 'editor' | 'reviewer' | 'reader';
export const ROLES: Record<Role, string> = {
  owner: 'Owner',
  admin: 'Manager',
  editor: 'Editor',
  reviewer: 'Approver',
  reader: 'Reader',
};

export const all: Role[] = ['owner', 'admin', 'editor', 'reviewer', 'reader'];
export const edit: Role[] = ['owner', 'admin', 'editor'];
export const look: Role[] = ['owner', 'admin', 'editor', 'reviewer'];
export const yes: Role[] = ['owner', 'admin', 'reviewer'];
export const run: Role[] = ['owner', 'admin'];
const per = (who: Role[], l: string): [string, Role[]][] =>
  l.split(' ').map((k) => [k.replace('_', ' /api/'), who]);
/** What is done for the page itself. */
export const PAGE = new Map<string, Role[]>([
  ...per(all, 'GET_me GET_stats GET_year GET_parts GET_calls GET_numbers.csv'),
  ...per(look, 'GET_name GET_editions GET_rooms GET_shorts POST_partcard POST_photo'),
  ...per(yes, 'POST_publish'),
  ...per(
    edit,
    'PUT_draft POST_file POST_ready POST_editions POST_editions/use POST_editions/drop POST_rooms POST_rooms/close POST_rooms/done POST_shorts POST_shorts/drop POST_mind/line POST_mind/pic POST_mind/prices POST_goods',
  ),
  ...per(
    run,
    'GET_messages POST_messages/delete POST_messages/done POST_messages/keep POST_messages/read POST_messages/sent POST_messages/tags POST_messages/won POST_parcel GET_person POST_person GET_more POST_joins POST_reviews POST_reviews/ask POST_notes GET_mail POST_mail POST_mail/drop POST_mail/send POST_mail/stop POST_mail/test GET_events GET_events/csv GET_events/one POST_events POST_events/add POST_events/drop POST_events/seat POST_air POST_assist POST_agent POST_costs GET_mind/seen POST_mind/seen POST_mind/reply POST_unpublish POST_slug POST_prove GET_people POST_follower/remove GET_export GET_site.zip GET_lists.csv GET_news.csv',
  ),
]);
/** What belongs to the person who is signed in, whichever page is open. */
export const SELF =
  /^(GET|POST) \/api\/(sign(in|up|out)|signout\/others|step|steps\/.*|passkey\/.*|password|bits(\/.*)?|care(\/.*)?|stock(\/.*)?|visit|follow)$/;
/** What anybody can ask without an account. */
export const OPEN =
  /^(GET|POST) \/api\/(rates|playing|like|import|check|feed|look|hit|report|message|half|lend|open|note|review|join|news|clap|attach|pin|pin\/okay|prepared|seat)$/;
export const known = (k: string): boolean => PAGE.has(k) || SELF.test(k) || OPEN.test(k);

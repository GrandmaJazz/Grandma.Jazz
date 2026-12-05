// Event IDs are identifiers, not credentials. Both downstream apps still authorize attendees.
const EVENT_ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const uuid = new RegExp('^' + EVENT_ID + '$','i');
const attendeePattern = new RegExp('^/events/manage/events/(' + EVENT_ID + ')/attendees/?$','i');

function validHostEventId(value) {
  return typeof value === 'string' && uuid.test(value) ? value.toLowerCase() : null;
}

function organizerAttendeesPath(value) {
  const id = validHostEventId(value);
  return id && '/events/manage/events/' + id + '/attendees';
}

function hostListEntryRedirect(pathname, method, organizerMode, isRsc = false) {
  if (method !== 'GET' || isRsc || organizerMode === '1') return null;
  const match = pathname.match(attendeePattern);
  const id = match && validHostEventId(match[1]);
  return id && '/events/host-list/?event=' + id;
}

module.exports = { hostListEntryRedirect, organizerAttendeesPath, validHostEventId };

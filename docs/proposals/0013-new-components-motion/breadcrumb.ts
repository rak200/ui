/**
 * The moments of the page on `ui-breadcrumb`'s links, which the review asked of every item a reader
 * points at and reaches by the keys: each link is the host's own element, so its rules go into the
 * page's tree, as the table's and the card's do, and its fills and its shadows are painted on a layer
 * a little past its text, since a link is a line of text with no room round it of its own. The
 * breadcrumb has no moment of its own.
 */
import { offer, proposeOnPage } from './frame.js';
import { moments, ringed, sheet } from './items.js';

proposeOnPage(
    sheet({
        component: 'breadcrumb',
        control: 'ui-breadcrumb > a',
        fills: 'ui-breadcrumb > a',
        layered: true,
    }),
);
offer(moments('breadcrumb'));
ringed(document.querySelectorAll('ui-breadcrumb > a'));

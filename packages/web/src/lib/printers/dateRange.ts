import { dateFromStr } from "../util/date";

const DATE_TIME_FORMAT = Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
});

const DATE_TIME_SHORT_FORMAT = Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
});

export function prettyPrintDateRange(start: Date, end: Date, short: boolean = false): string {
    if (typeof (short ? DATE_TIME_SHORT_FORMAT : DATE_TIME_FORMAT).formatRange === "function") {
        return (short ? DATE_TIME_SHORT_FORMAT : DATE_TIME_FORMAT).formatRange(start, end);
    } else {
        // return `${(short ? DATE_TIME_SHORT_FORMAT : DATE_TIME_FORMAT).format(start)} - ${(short ? DATE_TIME_SHORT_FORMAT : DATE_TIME_FORMAT).format(end)}`;
        const startFormatted = (short ? DATE_TIME_SHORT_FORMAT : DATE_TIME_FORMAT).format(start);
        const endFormatted = (short ? DATE_TIME_SHORT_FORMAT : DATE_TIME_FORMAT).format(end);
        if (startFormatted === endFormatted) {
            return startFormatted;
        } else {
            return `${startFormatted} - ${endFormatted}`;
        }
    }
}

export function prettyPrintDateRangeString(
    start: string,
    end: string,
    short: boolean = false
): string {
    return prettyPrintDateRange(dateFromStr(start), dateFromStr(end), short);
}

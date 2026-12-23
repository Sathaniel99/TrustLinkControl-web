import NotificationBell from "@/components/notification-bell"

export const Alerts = () => {

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none w-64 select-none overflow-hidden rounded border border-border bg-background sm:w-72 h-64 flex justify-center items-center">
            <NotificationBell count={100} className="animate-pulse" />
        </div>
    )
}
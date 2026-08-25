const rule = {
    id: 1,
    action: {
        type: "block",
    },
    condition: {
        urlFilter: "blockedSites",
        resourceTypes: ["main_frame"]
    }
}

const blockedSites = ["||example.com^", "||example2.com^"];
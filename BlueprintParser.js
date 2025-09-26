export async function loadBlueprint(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        console.log("Blueprint loaded successfully:", data);
        return data.house;
    } catch (error) {
        console.error("Could not load blueprint:", error);
        return null;
    }
}
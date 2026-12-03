import * as csv from "./csv";
import * as graphApi from "./graphApi";
import * as validate from "./validate";

export interface Env {
    AZURE_CLIENT_ID: string;
    AZURE_CLIENT_SECRET: string;
    AZURE_TENANT_ID: string;
    CODE_STORAGE_BUCKET: R2Bucket;
    ENVIRONMENT: string;
    MSFT_GRAPH_API_ROOT_URL: string;
    MSFT_LOGIN_ROOT_URL: string;
    ONEDRIVE_USER_PRINCIPAL: string;
    ONEDRIVE_RESTAURANT_CSV_PATH: string;
    RESTAURANT_DATA_BUCKET_PATH: string;
}

/* Transform CSV column values into the types expected by the client app.
 *
 * * Leading and trailing whitespace is stripped from every column.
 * * `mealTypes`: split on comma into an `Array<string>` and remove whitespace from each item.
 *   An empty cell becomes `[]`, not `null` — the client's `Restaurant.mealTypes` type is
 *   never nullable, and `filterStore.matchesMealTypesFilter` throws on `null`.
 * * `labels`: split on comma into an `Array<string>` and remove whitespace from each item.
 *   An empty cell becomes `[]`, not `null`, for the same reason (`Restaurant.labels` is
 *   never nullable).
 */
function transformCsvValue(columnName: csv.RawCsvValue, value: csv.RawCsvValue): csv.TransformCsvValue {
    if (value === null) {
        return columnName === "mealTypes" || columnName === "labels" ? [] : value;
    }

    let transformValue: csv.TransformCsvValue = value.trim();

    if (columnName === "mealTypes" || columnName === "labels") {
        transformValue = transformValue.split(",").map((label) => label.trim());
    }

    return transformValue;
}

/* Download master restaurant CSV from OneDrive, convert to JSON, and upload to the target bucket.
 */
async function syncMasterRestaurantDataFromOneDrive(env: Env): Promise<R2Object> {
    // Get Microsoft Graph API access token
    console.info(
        `Getting access token for tenant ${env.AZURE_TENANT_ID} and client ${env.AZURE_CLIENT_ID} using client credential from ${env.MSFT_LOGIN_ROOT_URL}`
    );
    const accessTokenResponse = await graphApi.getAccessToken(
        env.AZURE_CLIENT_ID,
        env.AZURE_CLIENT_SECRET,
        env.AZURE_TENANT_ID,
        env.MSFT_LOGIN_ROOT_URL
    );
    console.debug(`Access token expires in ${accessTokenResponse.expires_in} seconds`);
    const accessToken = accessTokenResponse.access_token;
    const graphApiAccessConfig = {
        accessToken: accessToken,
        graphRootUrl: env.MSFT_GRAPH_API_ROOT_URL,
    };

    // Resolve drive ID for user's OneDrive
    console.info(`Getting OneDrive ID for user principal ${env.ONEDRIVE_USER_PRINCIPAL}`);
    const driveResponse = await graphApi.getDriveForUserPrincipal(env.ONEDRIVE_USER_PRINCIPAL, graphApiAccessConfig);
    const driveId = driveResponse.id;
    console.debug("OneDrive metadata:", driveResponse);

    // Get download link for restaurants master CSV file
    console.info(`Getting download link for restaurant master CSV file at ${env.ONEDRIVE_RESTAURANT_CSV_PATH}`);
    const driveFileResponse = await graphApi.getDriveFileByPathFromRoot(
        driveId,
        env.ONEDRIVE_RESTAURANT_CSV_PATH,
        graphApiAccessConfig
    );
    console.debug("Restaurants CSV file metadata:", driveFileResponse);

    // Download CSV file and convert to JSON
    console.info("Downloading restaurants CSV file from OneDrive and converting to JSON");
    const restaurantData = await csv.convertRemoteCsvToJson({
        url: driveFileResponse["@microsoft.graph.downloadUrl"],
        transformValue: transformCsvValue,
    });
    console.debug(`Parsed ${restaurantData.length} records from the restaurants CSV`);

    // Throws on any invalid row, so the previously published JSON stays in place
    validate.assertValidRestaurantRecords(restaurantData);

    // Push JSON data to bucket
    console.info(`Uploading restaurant data to ${env.ENVIRONMENT} bucket`);
    const putResponse = await env.CODE_STORAGE_BUCKET.put(
        env.RESTAURANT_DATA_BUCKET_PATH,
        JSON.stringify(restaurantData),
        {
            httpMetadata: {
                contentType: "application/json",
            },
        }
    );
    console.info(`Uploaded object to bucket path ${putResponse.key} and received with etag ${putResponse.etag}`);
    return putResponse;
}

export default {
    async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
        try {
            await syncMasterRestaurantDataFromOneDrive(env);
        } catch (err) {
            console.error(`Restaurant data sync failed for scheduled cron "${event.cron}":`, err);
            throw err;
        }
    },
};

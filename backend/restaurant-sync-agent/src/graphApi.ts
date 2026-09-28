/* Return type for {@link getAccessToken}.
 */
export interface GetAccessTokenResponse {
    access_token: string;
    expires_in: number;
    ext_expires_in: number;
    token_type: string;
}

/* Get Microsoft Graph API access token from client credential.
 *
 * @see {@link https://learn.microsoft.com/en-us/graph/auth-v2-service?context=graph%2Fapi%2F1.0&view=graph-rest-1.0&tabs=http}
 */
export async function getAccessToken(
    azureClientId: string,
    azureClientSecret: string,
    azureTenantId: string,
    loginRootUrl: string,
    scopes: string = "https://graph.microsoft.com/.default"
): Promise<GetAccessTokenResponse> {
    const loginUrl = `${loginRootUrl}/${azureTenantId}/oauth2/v2.0/token`;
    const response = await fetch(loginUrl, {
        method: "POST",
        headers: new Headers({
            "Content-Type": "application/x-www-form-urlencoded",
        }),
        body: new URLSearchParams({
            client_id: azureClientId,
            client_secret: azureClientSecret,
            grant_type: "client_credentials",
            scope: scopes,
        }),
    });
    if (!response.ok) {
        throw new Error(
            `Failed to get Microsoft Graph API access token from client credential: ${response.statusText}`
        );
    }
    return response.json() as Promise<GetAccessTokenResponse>;
}

/* Configuration data to access the Microsoft Graph API.
 */
export interface GraphApiAccessConfig {
    /* Graph API access token. */
    accessToken: string;
    /* Root URL for Graph API (including scheme, e.g. "https://") */
    graphRootUrl: string;
}

/* Return type for {@link getDriveForUserPrincipal}.
 */
export interface GetDriveForUserPrincipalResponse {
    "@odata.context": string;
    createdDateTime: string;
    description: string;
    id: string;
    lastModifiedDateTime: string;
    name: string;
    webUrl: string;
    driveType: string;
    createdBy: {
        user: {
            jdisplayName: string;
        };
    };
    lastModifiedBy: {
        user: {
            email: string;
            id: string;
            displayName: string;
        };
    };
    owner: {
        user: {
            email: string;
            id: string;
            displayName: string;
        };
    };
}

/* Get OneDrive metadata for user.
 *
 * User principal should be the email of the user (e.g. "first.last@company.com").
 * @see {@link https://learn.microsoft.com/en-us/graph/api/resources/onedrive?view=graph-rest-1.0}
 */
export async function getDriveForUserPrincipal(
    userPrincipal: string,
    graphApiAccessConfig: GraphApiAccessConfig
): Promise<GetDriveForUserPrincipalResponse> {
    const url = `${graphApiAccessConfig.graphRootUrl}/users/${encodeURIComponent(userPrincipal)}/drive`;
    const response = await fetch(url, {
        method: "GET",
        headers: new Headers({
            Authorization: `Bearer ${graphApiAccessConfig.accessToken}`,
        }),
    });
    if (!response.ok) {
        throw new Error(`Failed to get OneDrive metadata for user principal ${userPrincipal}: ${response.statusText}`);
    }
    return response.json() as Promise<GetDriveForUserPrincipalResponse>;
}

/* Return type for {@link getDriveFileByPathFromRoot}.
 */
export interface GetDriveFileByPathFromRootResponse {
    "@odata.context": string;
    "@microsoft.graph.downloadUrl": string;
    createdDateTime: string;
    eTag: string;
    id: string;
    lastModifiedDateTime: string;
    name: string;
    webUrl: string;
    cTag: string;
    size: number;
    createdBy: {
        user: {
            email: string;
            id: string;
            displayName: string;
        };
    };
    lastModifiedBy: {
        user: {
            email: string;
            id: string;
            displayName: string;
        };
    };
    parentReference: {
        driveType: string;
        driveId: string;
        id: string;
        path: string;
        siteId: string;
    };
    file: {
        mimeType: string;
        hashes: {
            quickXorHash: string;
        };
    };
    fileSystemInfo: {
        createdDateTime: string;
        lastModifiedDateTime: string;
    };
}

/* Get metadata for file on a OneDrive drive using path from the drive root.
 *
 * @see {@link https://learn.microsoft.com/en-us/graph/api/resources/onedrive?view=graph-rest-1.0}
 */
export async function getDriveFileByPathFromRoot(
    driveId: string,
    filePath: string,
    graphApiAccessConfig: GraphApiAccessConfig
): Promise<GetDriveFileByPathFromRootResponse> {
    // Encode each path segment individually rather than the whole path — the Graph
    // API's `root:/{path}` addressing needs literal `/` separators between segments.
    const encodedFilePath = filePath.split("/").map(encodeURIComponent).join("/");
    const url = `${graphApiAccessConfig.graphRootUrl}/drives/${encodeURIComponent(driveId)}/root:/${encodedFilePath}`;
    const response = await fetch(url, {
        method: "GET",
        headers: new Headers({
            Authorization: `Bearer ${graphApiAccessConfig.accessToken}`,
        }),
    });
    if (!response.ok) {
        throw new Error(`Failed to get drive file metadata for path ${filePath}: ${response.statusText}`);
    }
    return response.json() as Promise<GetDriveFileByPathFromRootResponse>;
}

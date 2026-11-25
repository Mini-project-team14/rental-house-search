/**
 * Original Google Stitch architectural asset URLs from stitch_rentfinder_home_page_interface.
 * Used for hero/category artwork and graceful card fallbacks when database demo URLs are unreachable.
 */
export const STITCH_ASSETS = {
  heroBg:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDHuR9LmB099nuCEw19SACylishzuoVkyltvStJacppT7bAB35LcNkCWUCAeJ1Fi4aBDQiWV3HYb2p7UxLBaSpzZ-2xVkn5iOKd5mbYoR_FYTdyq340J-wceQuHXQhHeIxEjxnFxzf05W6kuxKFK1D25P8ER59huMbX-h61usdWyV5Dq9vqAsqQl-_Si2I7Yrdn_9s9mvYkNqGLhxnnh78v24tI4DK6DuruCIDZUyg',
  rentalHouse:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAAVb-YC-IyE16Z-G59dX_3SP2ARfOUfLv0Rnz6dyOdUMH4lppFYgR3jqU_nIxUHMsLbun-YijGpMq3qAxosXypFDIWp36ixf3KXWWa6oJdi6O6MNfVxSdOSoqfOIL5ONPWgGvyQl1QMJhwcZ6eL020SONHAmCYziItGrr0b0wQdYuQ5XtCD4JRBSGupScmHBaUTmu5KAEAB32YkslqygF5ZJrWRsUAo7HRMH6_wjc',
  apartment:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAIKcJEmHDSDIsGXpYYcwtDYmKCbPE3AZ5XljygmHoxR23GV5CTUTE8nmFDJK6SHqMjdFtrf1KNDmKIYb8QfFWO2u0pNNg-6RDf60B6nQlA1vVDmiCmOv2hwrCgjMvBXGGVgsEsKD-Xq6jaeYkP9qNV-5T0VhjL3vfVg6ozAJwYJKR0Szitks6-Fgpso1Ui6OWQomNq3u8yk71kXK6UKpGs_Xc8C7pznlu_Nr0re2s',
  privateRoom:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBWMrLyy6f9mXHf5iujX3PFRBwzcQPnbB2hgHCMPDB2nnBsfZK1hWwBVfDY_0mPFdDgDQpb04kzmGmouMkiRk4rlX9n_LZ1R3zFEYacxD4Ag3f5N4EvXCp69h32ALhHXEJkx-aFXq-TPRmfTbgE_Hm6-HrbQ8GjWbVa6_9tcUo5DrpzCLSF-lBOsutaDls0Cy0Rhype9_G2_wX8chQE7l5a3YdimITsLOwUy5lqegg',
  pgRoom:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAnPMV1JJ90jRtC8scK6aPlNLFHcGgX1bLJkltk0qGOPe2_wMgUXzRWkgk6lfAqBIkR--BOem8FT6EOSLgLw_FLRCzWwQHG3C47QY-rr_DMZYTfz07LQ_EM-HXDghBQrAXFFObYoEbqM-3wvMtK_Uuebc9DZOWMDqVUdw07Yi2d77FUmAfyz_BAE8pNGnaE3fpj4FzEM6vgsNAmeDhIx7HCNQ-GplZRkTZeFD_9h3g',
  villaCat:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBgmByeZu6Dx-OpqQ2jiwKxq3bDQMwWMrPkZ2bUPLI-3E0FAF_jTqNIU9M93eTPU11qm-Un-RBXD8ebvgkAdSSo38PC17OPui2xCXq1wrTgV3fxbzaMqMH45b9igWZ63eNvQfxFSnq5eCUQMtf2ZNJz7B9qW_TRosK0OB2a9yXM_MUlIaOg7MpuaV7KEfJV6LoruVrgAC-mTxlTZPrzrnC3f7Pji1Ln4EMSEJZMwwc',
  apartmentCat:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCUbxPjPwZVOWmn2zDqALjTX_RpaqVmR65LcXu_c8HqXXAJ-L7AE1MVlyajEI1bV_B-AU8UMR2_dMyvLXkFJqCyKvK6k4TxRCE9S1F-D4dvl7a-FiUpOtRGyliny6XG5TivyZqCB4C7TVNiQYdhnHlzpfkvqhmoLlreZUazN2wukjtxARb6zcYKRhNP4GwYZusHrKIfi2YFWdGnswE52MofGbUDiEh3G2kbg8Rmshk',
  pgCat:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCu-TcrEIzwNPxOHM9RSMn15Q6b3vN52x_XK3IX0BUafddfWssGQs_O-iqD4V4CWmGq3AX73WWzIDOqHdEhw3JuU_152SfoTRdZogm-X4PXxQtnQxxzoww1Z0aTc8Ji4RuItaU22rK5N6Gd_Xw4_0wQk7iZjdAw181y6o5B_mSqtWiXQahPOPbSJg8acovHi-H3BOIPNXURL40mn6lcFjy9p02v_xcaWOc0D5aOz_g'
};

export function getPropertyCoverFallback(property = {}) {
  const type = String(property.property_type || '').toLowerCase();
  const bhk = String(property.bhk_room_type || '').toLowerCase();
  if (type.includes('pg') || bhk.includes('sharing')) {
    return STITCH_ASSETS.pgRoom;
  }
  if (bhk.includes('1') || bhk.includes('studio')) {
    return STITCH_ASSETS.apartment;
  }
  return STITCH_ASSETS.rentalHouse;
}
